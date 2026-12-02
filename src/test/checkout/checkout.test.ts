import { describe, expect, it, vi } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import {
  createCheckoutCommandHandler,
  PAYMENT_FAILURE_MESSAGE,
  prepareCheckout,
  submitSimulatedCheckout,
} from '../../domain/checkout';
import type { CartLine } from '../../state/sessionStore';
import { createAppStateOwner } from '../../state/appStateOwner';
import { createSessionStore } from '../../state/sessionStore';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function getRestaurant(catalog: Catalog, name: string) {
  const restaurant = catalog.restaurants.find((record) => record.name === name);
  if (!restaurant) {
    throw new Error(`Missing sample restaurant: ${name}`);
  }
  return restaurant;
}

function getMenuItem(catalog: Catalog, name: string) {
  const item = catalog.menuItems.find((record) => record.name === name);
  if (!item) {
    throw new Error(`Missing sample menu item: ${name}`);
  }
  return item;
}

const address = {
  houseOrBuilding: '  Demo Building 12 ',
  streetOrLocality: '  Sample Locality ',
};

describe('simulated checkout', () => {
  it('prepares charges from eligible lines only and rejects a blocked-only cart', () => {
    const catalog = getCatalog();
    const amma = getRestaurant(catalog, 'Amma Kitchen');
    const idliHouse = getRestaurant(catalog, 'Idli House');
    const dosa = getMenuItem(catalog, 'Masala Dosa');
    const mixedCart: CartLine[] = [
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 2 },
      { restaurantId: idliHouse.id, offeringId: dosa.id, quantity: 1 },
    ];

    const review = prepareCheckout(mixedCart, catalog, 'Chennai');
    expect(review.success).toBe(true);
    if (!review.success) {
      return;
    }
    expect(review.value.summary.eligibleSubtotalPaise).toBe(24_000);
    expect(review.value.summary.blockedSubtotalPaise).toBe(12_000);
    expect(review.value.pricing).toEqual({
      subtotalPaise: 24_000,
      deliveryFeePaise: 240,
      taxPaise: 600,
      totalPaise: 24_840,
    });

    const blockedOnly = prepareCheckout([mixedCart[1]], catalog, 'Chennai');
    expect(blockedOnly).toMatchObject({
      success: false,
      error: { code: 'no-eligible-items' },
    });
  });

  it('returns the exact failure without creating an order or changing cart lines', () => {
    const catalog = getCatalog();
    const amma = getRestaurant(catalog, 'Amma Kitchen');
    const dosa = getMenuItem(catalog, 'Masala Dosa');
    const cart: CartLine[] = [
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 2 },
    ];

    const result = submitSimulatedCheckout({
      cart,
      catalog,
      address,
      city: 'Chennai',
      outcome: 'failure',
    });

    expect(result).toEqual({
      success: true,
      value: {
        outcome: 'failure',
        message: PAYMENT_FAILURE_MESSAGE,
        pricing: {
          subtotalPaise: 24_000,
          deliveryFeePaise: 240,
          taxPaise: 600,
          totalPaise: 24_840,
        },
      },
    });
    expect(cart).toEqual([
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 2 },
    ]);
  });

  it('creates one eligible-items order and retains blocked cart lines on success', () => {
    const catalog = getCatalog();
    const amma = getRestaurant(catalog, 'Amma Kitchen');
    const idliHouse = getRestaurant(catalog, 'Idli House');
    const dosa = getMenuItem(catalog, 'Masala Dosa');
    const unavailableItem = catalog.menuItems.find(
      (item) => item.availability === 'unavailable',
    );
    if (!unavailableItem) {
      throw new Error('Expected an unavailable sample menu item.');
    }
    const cart: CartLine[] = [
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 2 },
      {
        restaurantId: amma.id,
        offeringId: unavailableItem.id,
        quantity: 1,
        scheduledFor: 'Available tomorrow',
      },
      { restaurantId: idliHouse.id, offeringId: dosa.id, quantity: 1 },
    ];

    const result = submitSimulatedCheckout({
      cart,
      catalog,
      address,
      city: 'Chennai',
      outcome: 'success',
      orderId: 'demo-order-1',
      createdAt: '2026-11-20T13:00:00.000Z',
    });

    expect(result.success).toBe(true);
    if (!result.success || result.value.outcome !== 'success') {
      return;
    }
    expect(result.value.order).toMatchObject({
      orderId: 'demo-order-1',
      simulated: true,
      address: {
        houseOrBuilding: 'Demo Building 12',
        streetOrLocality: 'Sample Locality',
        city: 'Chennai',
      },
      subtotalPaise: 24_000 + unavailableItem.priceInr * 100,
    });
    expect(result.value.order.lines).toContainEqual({
      restaurantId: amma.id,
      offeringId: unavailableItem.id,
      quantity: 1,
      scheduledFor: 'Available tomorrow',
    });
    expect(result.value.order.lines).toHaveLength(2);
    expect(result.value.remainingCart).toEqual([
      { restaurantId: idliHouse.id, offeringId: dosa.id, quantity: 1 },
    ]);
  });

  it('blocks cross-city and unscheduled-unavailable lines while preserving them in the cart', () => {
    const catalog = getCatalog();
    const amma = getRestaurant(catalog, 'Amma Kitchen');
    const dosa = getMenuItem(catalog, 'Masala Dosa');
    const otherCityRestaurant = catalog.restaurants.find(
      (restaurant) =>
        restaurant.locationId !== amma.locationId &&
        restaurant.deliveryStatus === 'delivering',
    );
    const unavailableItem = catalog.menuItems.find(
      (item) => item.availability === 'unavailable',
    );
    if (!otherCityRestaurant || !unavailableItem) {
      throw new Error('Expected current-city and unavailable catalog fixtures.');
    }
    const cart: CartLine[] = [
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 1 },
      {
        restaurantId: otherCityRestaurant.id,
        offeringId: dosa.id,
        quantity: 1,
      },
      {
        restaurantId: amma.id,
        offeringId: unavailableItem.id,
        quantity: 1,
      },
    ];

    const review = prepareCheckout(cart, catalog, 'Chennai');
    expect(review.success).toBe(true);
    if (!review.success) {
      return;
    }
    expect(review.value.summary.eligibleLines.map(({ line }) => line)).toEqual([
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 1 },
    ]);
    expect(review.value.summary.blockedLines).toHaveLength(2);
    expect(review.value.pricing.subtotalPaise).toBe(12_000);

    const result = submitSimulatedCheckout({
      cart,
      catalog,
      address,
      city: 'Chennai',
      outcome: 'success',
      orderId: 'demo-order-current-city-only',
      createdAt: '2026-11-20T13:00:00.000Z',
    });
    expect(result.success).toBe(true);
    if (!result.success || result.value.outcome !== 'success') {
      return;
    }
    expect(result.value.order.lines).toEqual([
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 1 },
    ]);
    expect(result.value.remainingCart).toHaveLength(2);
    expect(result.value.remainingCart).toEqual(expect.arrayContaining([
      {
        restaurantId: otherCityRestaurant.id,
        offeringId: dosa.id,
        quantity: 1,
      },
      {
        restaurantId: amma.id,
        offeringId: unavailableItem.id,
        quantity: 1,
      },
    ]));
  });

  it('commits only intent and revalidates the latest owner cart with no-change failure', () => {
    const catalog = getCatalog();
    const amma = getRestaurant(catalog, 'Amma Kitchen');
    const idliHouse = getRestaurant(catalog, 'Idli House');
    const dosa = getMenuItem(catalog, 'Masala Dosa');
    const owner = createAppStateOwner({
      store: createSessionStore(() => undefined),
      catalog,
      commandHandlers: {
        checkout: createCheckoutCommandHandler(() => ({
          orderId: 'demo-order-owner',
          createdAt: '2026-11-20T13:00:00.000Z',
        })),
      },
    });
    owner.setProfile({ displayName: 'Demo diner', selectedCity: 'Chennai' });
    owner.setCart([{ restaurantId: amma.id, offeringId: dosa.id, quantity: 1 }]);
    owner.setCheckoutAddressDraft(address);
    owner.setCart([
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 2 },
      { restaurantId: idliHouse.id, offeringId: dosa.id, quantity: 1 },
    ]);
    const beforeFailure = owner.getState();
    const listener = vi.fn();
    owner.subscribe(listener);

    const failed = owner.commitCheckout({ kind: 'checkout', outcome: 'failure' });
    expect(failed).toMatchObject({
      accepted: true,
      changed: false,
      value: {
        kind: 'payment-failure',
        message: PAYMENT_FAILURE_MESSAGE,
      },
    });
    expect(owner.getState()).toEqual(beforeFailure);
    expect(listener).not.toHaveBeenCalled();

    const success = owner.commitCheckout({ kind: 'checkout', outcome: 'success' });
    expect(success).toMatchObject({
      accepted: true,
      changed: true,
      state: {
        cart: [{ restaurantId: idliHouse.id, offeringId: dosa.id, quantity: 1 }],
        orders: [
          {
            orderId: 'demo-order-owner',
            lines: [{ restaurantId: amma.id, offeringId: dosa.id, quantity: 2 }],
            address: { city: 'Chennai' },
          },
        ],
        checkoutAddressDraft: null,
      },
    });
    expect(success.persistence).toEqual({
      cart: 'memory-only',
      orders: 'memory-only',
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('rejects blank fictional addresses, invalid outcomes, and missing success metadata', () => {
    const catalog = getCatalog();
    const amma = getRestaurant(catalog, 'Amma Kitchen');
    const dosa = getMenuItem(catalog, 'Masala Dosa');
    const cart: CartLine[] = [
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 1 },
    ];

    expect(
      submitSimulatedCheckout({
        cart,
        catalog,
        address: { houseOrBuilding: ' ', streetOrLocality: 'Sample Street' },
        city: 'Chennai',
        outcome: 'success',
        orderId: 'demo-order-1',
        createdAt: '2026-11-20T13:00:00.000Z',
      }),
    ).toMatchObject({ success: false, error: { code: 'invalid-address' } });

    expect(
      submitSimulatedCheckout({
        cart,
        catalog,
        address,
        city: 'Chennai',
        outcome: 'unknown',
      }),
    ).toMatchObject({ success: false, error: { code: 'invalid-outcome' } });

    expect(
      submitSimulatedCheckout({
        cart,
        catalog,
        address,
        city: 'Chennai',
        outcome: 'success',
      }),
    ).toMatchObject({ success: false, error: { code: 'invalid-order-metadata' } });
  });
});
