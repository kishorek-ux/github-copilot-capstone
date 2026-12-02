import { beforeEach, describe, expect, it } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import {
  createReorderCommandHandler,
  prepareReorder,
} from '../../domain/orders';
import { cityChangeConsentToken, createAppStateOwner } from '../../state/appStateOwner';
import { sessionStore } from '../../state/sessionStore';
import type { SampleCity, SessionOrder } from '../../state/sessionStore';
import { createCityConfirmCommandHandler } from '../../features/profile/cityConfirmCommand';
import { createCheckoutCommandHandler } from '../../domain/checkout';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function findRestaurant(
  catalog: Catalog,
  predicate: (restaurant: Catalog['restaurants'][number]) => boolean,
) {
  const restaurant = catalog.restaurants.find(predicate);
  if (!restaurant) {
    throw new Error('Expected a matching sample restaurant.');
  }
  return restaurant;
}

function findMenuItem(catalog: Catalog, availability: 'available' | 'unavailable' = 'available') {
  const item = catalog.menuItems.find((candidate) => candidate.availability === availability);
  if (!item) {
    throw new Error(`Expected a ${availability} sample menu item.`);
  }
  return item;
}

function orderWith(
  lines: SessionOrder['lines'],
  orderId = 'demo-order-1',
  city: SampleCity = 'Chennai',
): SessionOrder {
  return {
    orderId,
    createdAt: '2026-11-20T13:00:00.000Z',
    simulated: true,
    lines,
    address: {
      houseOrBuilding: 'Fictional building',
      streetOrLocality: 'Sample locality',
      city,
    },
    subtotalPaise: 12_000,
    deliveryFeePaise: 120,
    taxPaise: 300,
    totalPaise: 12_420,
  };
}

beforeEach(() => {
  window.sessionStorage.clear();
  sessionStore.write('cart', []);
  sessionStore.write('orders', []);
});

describe('order reorder rules', () => {
  it('caps each restaurant/offering line independently, including repeated saved lines', () => {
    const catalog = getCatalog();
    const chennai = catalog.locations.find((location) => location.city === 'Chennai');
    if (!chennai) {
      throw new Error('Expected Chennai in the sample catalog.');
    }
    const restaurants = catalog.restaurants.filter(
      (restaurant) =>
        restaurant.locationId === chennai.id &&
        restaurant.deliveryStatus === 'delivering',
    );
    if (restaurants.length < 3) {
      throw new Error('Expected three currently delivering Chennai restaurants.');
    }
    const item = findMenuItem(catalog);
    const order = orderWith([
      { restaurantId: restaurants[0].id, offeringId: item.id, quantity: 4 },
      { restaurantId: restaurants[0].id, offeringId: item.id, quantity: 2 },
      { restaurantId: restaurants[1].id, offeringId: item.id, quantity: 3 },
      { restaurantId: restaurants[2].id, offeringId: item.id, quantity: 2 },
    ]);

    const result = prepareReorder(
      order,
      [
        { restaurantId: restaurants[0].id, offeringId: item.id, quantity: 5 },
        { restaurantId: restaurants[1].id, offeringId: item.id, quantity: 5 },
        { restaurantId: restaurants[2].id, offeringId: item.id, quantity: 6 },
      ],
      catalog,
      'Chennai',
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(result.value.cart).toEqual([
      { restaurantId: restaurants[0].id, offeringId: item.id, quantity: 6 },
      { restaurantId: restaurants[1].id, offeringId: item.id, quantity: 6 },
      { restaurantId: restaurants[2].id, offeringId: item.id, quantity: 6 },
    ]);
    expect(result.value.added.map(({ line }) => line)).toEqual([
      { restaurantId: restaurants[0].id, offeringId: item.id, quantity: 1 },
      { restaurantId: restaurants[1].id, offeringId: item.id, quantity: 1 },
    ]);
    expect(result.value.reduced).toMatchObject([
      {
        line: { restaurantId: restaurants[0].id, offeringId: item.id, quantity: 4 },
        addedQuantity: 1,
        omittedQuantity: 3,
      },
      {
        line: { restaurantId: restaurants[1].id, offeringId: item.id, quantity: 3 },
        addedQuantity: 1,
        omittedQuantity: 2,
      },
    ]);
    expect(result.value.skipped).toMatchObject([
      {
        line: { restaurantId: restaurants[0].id, offeringId: item.id, quantity: 2 },
        reason: 'This cart line is already at the maximum quantity of 6.',
      },
      {
        line: { restaurantId: restaurants[2].id, offeringId: item.id, quantity: 2 },
        reason: 'This cart line is already at the maximum quantity of 6.',
      },
    ]);
  });

  it('skips out-of-city, non-delivering, and unavailable lines with distinct explanations', () => {
    const catalog = getCatalog();
    const chennai = catalog.locations.find((location) => location.city === 'Chennai');
    const bengaluru = catalog.locations.find((location) => location.city === 'Bengaluru');
    if (!chennai || !bengaluru) {
      throw new Error('Expected Chennai and Bengaluru in the sample catalog.');
    }
    const outsideRestaurant = findRestaurant(
      catalog,
      (restaurant) =>
        restaurant.locationId === bengaluru.id &&
        restaurant.deliveryStatus === 'delivering',
    );
    const blockedRestaurant = findRestaurant(
      catalog,
      (restaurant) =>
        restaurant.locationId === chennai.id &&
        restaurant.deliveryStatus === 'not-delivering',
    );
    const deliveringRestaurant = findRestaurant(
      catalog,
      (restaurant) =>
        restaurant.locationId === chennai.id &&
        restaurant.deliveryStatus === 'delivering',
    );
    const availableItem = findMenuItem(catalog);
    const unavailableItem = findMenuItem(catalog, 'unavailable');
    const order = orderWith([
      { restaurantId: outsideRestaurant.id, offeringId: availableItem.id, quantity: 1 },
      { restaurantId: blockedRestaurant.id, offeringId: availableItem.id, quantity: 1 },
      { restaurantId: deliveringRestaurant.id, offeringId: unavailableItem.id, quantity: 2 },
    ]);

    const result = prepareReorder(order, [], catalog, 'Chennai');

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(result.value.cart).toEqual([]);
    expect(result.value.skipped.map(({ reason }) => reason)).toEqual([
      'This restaurant is outside your active city (Chennai).',
      'This restaurant is not delivering right now.',
      'This item is currently unavailable. Reorder does not schedule unavailable items.',
    ]);
    expect(result.value.added).toEqual([]);
    expect(result.value.reduced).toEqual([]);
  });

  it('re-reads the selected order, city, cart, and catalog inside the shared owner command', () => {
    const catalog = getCatalog();
    const chennai = catalog.locations.find((location) => location.city === 'Chennai');
    if (!chennai) {
      throw new Error('Expected Chennai in the sample catalog.');
    }
    const restaurant = findRestaurant(
      catalog,
      (candidate) =>
        candidate.locationId === chennai.id &&
        candidate.deliveryStatus === 'delivering',
    );
    const item = findMenuItem(catalog);
    const firstOrder = orderWith(
      [{ restaurantId: restaurant.id, offeringId: item.id, quantity: 1 }],
      'demo-order-first',
    );
    const latestOrder = orderWith(
      [{ restaurantId: restaurant.id, offeringId: item.id, quantity: 4 }],
      'demo-order-latest',
    );
    sessionStore.write('orders', [firstOrder, latestOrder]);

    const owner = createAppStateOwner({
      catalog,
      commandHandlers: {
        cityConfirm: createCityConfirmCommandHandler(),
        checkout: createCheckoutCommandHandler(),
        reorder: createReorderCommandHandler(),
      },
    });
    owner.setProfile({ displayName: 'Reorder Demo', selectedCity: 'Chennai' });
    owner.setCart([{ restaurantId: restaurant.id, offeringId: item.id, quantity: 5 }]);

    const latestCatalog = structuredClone(catalog);
    latestCatalog.menuItems.find((candidate) => candidate.id === item.id)!.availability =
      'unavailable';
    expect(owner.setCatalog(latestCatalog).accepted).toBe(true);

    const latestResult = owner.commitReorder({
      kind: 'reorder',
      orderId: 'demo-order-latest',
    });
    expect(latestResult.accepted).toBe(true);
    expect(latestResult.value).toMatchObject({
      kind: 'reorder-success',
      orderId: 'demo-order-latest',
      plan: {
        skipped: [
          {
            line: { quantity: 4 },
            reason: 'This item is currently unavailable. Reorder does not schedule unavailable items.',
          },
        ],
      },
    });
    expect(owner.getState().cart).toEqual([
      { restaurantId: restaurant.id, offeringId: item.id, quantity: 5 },
    ]);
    expect(owner.getState().orders).toEqual([firstOrder, latestOrder]);

    owner.setCart([]);
    const beforeCityChange = owner.getState();
    expect(
      owner.commitCityConfirm({
        kind: 'city-confirm',
        profile: { displayName: 'Reorder Demo', selectedCity: 'Bengaluru' },
        consentToken: cityChangeConsentToken(beforeCityChange),
        confirmed: false,
      }).accepted,
    ).toBe(true);
    const currentCityResult = owner.commitReorder({
      kind: 'reorder',
      orderId: 'demo-order-latest',
    });
    expect(currentCityResult.value).toMatchObject({
      kind: 'reorder-success',
      plan: {
        skipped: [
          {
            reason: 'This restaurant is outside your active city (Bengaluru).',
          },
        ],
      },
    });
    expect(owner.getState().cart).toEqual([]);
    expect(owner.getState().orders).toEqual([firstOrder, latestOrder]);
  });
});
