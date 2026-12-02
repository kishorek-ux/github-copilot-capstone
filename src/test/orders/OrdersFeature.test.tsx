import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import { DiscoveryScreen } from '../../features/discovery/DiscoveryScreen';
import { cityChangeConsentToken } from '../../state/appStateOwner';
import { sessionStore } from '../../state/sessionStore';
import type { SessionOrder } from '../../state/sessionStore';
import { createTestAppStateOwner } from '../createTestAppStateOwner';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function makeOrder(lines: SessionOrder['lines']): SessionOrder {
  return {
    orderId: 'demo-order-history-test',
    createdAt: '2026-11-20T13:00:00.000Z',
    simulated: true,
    lines,
    address: {
      houseOrBuilding: 'Fictional building',
      streetOrLocality: 'Sample locality',
      city: 'Chennai',
    },
    subtotalPaise: 12_345,
    deliveryFeePaise: 123,
    taxPaise: 309,
    totalPaise: 12_777,
  };
}

function renderDiscovery(catalog = getCatalog(), cart: SessionOrder['lines'] = []) {
  const owner = createTestAppStateOwner('Chennai', 'Orders Demo', catalog);
  if (cart.length > 0) {
    const saved = owner.setCart(cart);
    if (!saved.accepted) {
      throw new Error(saved.message ?? 'Could not seed the test cart.');
    }
  }
  return { owner, ...render(<DiscoveryScreen owner={owner} />) };
}

beforeEach(() => {
  window.sessionStorage.clear();
  sessionStore.write('cart', []);
  sessionStore.write('orders', []);
});

describe('session-only order history and reorder', () => {
  it('shows the combined order, separate charges, and session-only notice', () => {
    const catalog = getCatalog();
    const restaurant = catalog.restaurants.find(({ name }) => name === 'Amma Kitchen');
    const item = catalog.menuItems.find(({ name }) => name === 'Masala Dosa');
    if (!restaurant || !item) {
      throw new Error('Expected the Chennai sample restaurant and menu item.');
    }
    sessionStore.write(
      'orders',
      [
        makeOrder([
          { restaurantId: restaurant.id, offeringId: item.id, quantity: 1 },
        ]),
      ],
    );

    renderDiscovery(catalog);
    fireEvent.click(screen.getByRole('button', { name: 'Order history' }));

    const history = screen.getByRole('region', { name: 'Your demo orders' });
    expect(
      within(history).getByText(/stored only for this browser session/i),
    ).toBeInTheDocument();
    expect(
      within(history).getByText(/Masala Dosa from Amma Kitchen/),
    ).toBeInTheDocument();
    expect(within(history).getByText('₹123.45')).toBeInTheDocument();
    expect(within(history).getByText('₹1.23')).toBeInTheDocument();
    expect(within(history).getByText('₹3.09')).toBeInTheDocument();
    expect(within(history).getByText('₹127.77')).toBeInTheDocument();
  });

  it('reorders from latest state, shows every skip and reduction, and never schedules or checks out', () => {
    const catalog = getCatalog();
    const chennai = catalog.locations.find((location) => location.city === 'Chennai');
    const bengaluru = catalog.locations.find((location) => location.city === 'Bengaluru');
    if (!chennai || !bengaluru) {
      throw new Error('Expected Chennai and Bengaluru in the sample catalog.');
    }
    const deliveringRestaurants = catalog.restaurants.filter(
      (restaurant) =>
        restaurant.locationId === chennai.id &&
        restaurant.deliveryStatus === 'delivering',
    );
    const blockedRestaurant = catalog.restaurants.find(
      (restaurant) =>
        restaurant.locationId === chennai.id &&
        restaurant.deliveryStatus === 'not-delivering',
    );
    const outsideRestaurant = catalog.restaurants.find(
      (restaurant) =>
        restaurant.locationId === bengaluru.id &&
        restaurant.deliveryStatus === 'delivering',
    );
    const availableItem = catalog.menuItems.find(
      (item) => item.name === 'Masala Dosa' && item.availability === 'available',
    );
    const unavailableItem = catalog.menuItems.find(
      (item) => item.availability === 'unavailable',
    );
    if (
      deliveringRestaurants.length < 2 ||
      !blockedRestaurant ||
      !outsideRestaurant ||
      !availableItem ||
      !unavailableItem
    ) {
      throw new Error('Expected the sample catalog to cover every reorder eligibility state.');
    }

    const order = makeOrder([
      { restaurantId: deliveringRestaurants[0].id, offeringId: availableItem.id, quantity: 2 },
      { restaurantId: deliveringRestaurants[1].id, offeringId: availableItem.id, quantity: 2 },
      { restaurantId: blockedRestaurant.id, offeringId: availableItem.id, quantity: 1 },
      { restaurantId: deliveringRestaurants[1].id, offeringId: unavailableItem.id, quantity: 1 },
      { restaurantId: outsideRestaurant.id, offeringId: availableItem.id, quantity: 1 },
    ]);
    sessionStore.write('orders', [order]);
    const { owner } = renderDiscovery(catalog, [
      { restaurantId: deliveringRestaurants[0].id, offeringId: availableItem.id, quantity: 5 },
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Order history' }));
    const history = screen.getByRole('region', { name: 'Your demo orders' });
    fireEvent.click(
      within(history).getByRole('button', {
        name: 'Reorder items from demo-order-history-test',
      }),
    );

    const results = within(history).getByRole('region', {
      name: 'Reorder results for demo-order-history-test',
    });
    expect(
      within(history).getByText(
        /rechecked against your latest city, cart, and catalog/i,
      ),
    ).toBeInTheDocument();
    expect(
      within(results).getByText(
        `1 × Masala Dosa from ${deliveringRestaurants[0].name}`,
      ),
    ).toBeInTheDocument();
    expect(
      within(results).getByText(/added 1 of 2; 1 saved unit omitted/),
    ).toBeInTheDocument();
    expect(
      within(results).getByText(/outside your active city \(Chennai\)/),
    ).toBeInTheDocument();
    expect(
      within(results).getByText(/This restaurant is not delivering right now/),
    ).toBeInTheDocument();
    expect(
      within(results).getByText(/Reorder does not schedule unavailable items/),
    ).toBeInTheDocument();
    expect(within(results).getByText(/No order was placed/)).toBeInTheDocument();
    expect(
      within(results).queryByRole('button', { name: /Available tomorrow/ }),
    ).not.toBeInTheDocument();
    expect(
      within(history).queryByRole('button', { name: 'Submit simulated outcome' }),
    ).not.toBeInTheDocument();
    expect(owner.getState().cart).toEqual([
      { restaurantId: deliveringRestaurants[0].id, offeringId: availableItem.id, quantity: 6 },
      { restaurantId: deliveringRestaurants[1].id, offeringId: availableItem.id, quantity: 2 },
    ]);
    expect(owner.getState().orders).toEqual([order]);

    fireEvent.click(within(history).getByRole('link', { name: 'Back to browsing' }));
    fireEvent.click(
      screen.getByRole('button', { name: `View menu for ${deliveringRestaurants[0].name}` }),
    );
    const menu = screen.getByRole('region', {
      name: `Menu for ${deliveringRestaurants[0].name}`,
    });
    fireEvent.click(
      within(menu).getByRole('button', {
        name: `Schedule for tomorrow: ${unavailableItem.name} from ${deliveringRestaurants[0].name}`,
      }),
    );
    expect(owner.getState().cart).toContainEqual({
      restaurantId: deliveringRestaurants[0].id,
      offeringId: unavailableItem.id,
      quantity: 1,
      scheduledFor: 'Available tomorrow',
    });
  });

  it('visibly reports an order line that became out of city after history was rendered', () => {
    const catalog = getCatalog();
    const chennai = catalog.locations.find((location) => location.city === 'Chennai');
    if (!chennai) {
      throw new Error('Expected Chennai in the sample catalog.');
    }
    const restaurant = catalog.restaurants.find(
      (candidate) =>
        candidate.locationId === chennai.id &&
        candidate.deliveryStatus === 'delivering',
    );
    const item = catalog.menuItems.find(
      (candidate) => candidate.availability === 'available',
    );
    if (!restaurant || !item) {
      throw new Error('Expected a currently available Chennai offering.');
    }
    const order = makeOrder([
      { restaurantId: restaurant.id, offeringId: item.id, quantity: 2 },
    ]);
    sessionStore.write('orders', [order]);
    const { owner } = renderDiscovery(catalog);

    fireEvent.click(screen.getByRole('button', { name: 'Order history' }));
    const history = screen.getByRole('region', { name: 'Your demo orders' });
    const currentState = owner.getState();
    const cityChange = owner.commitCityConfirm({
      kind: 'city-confirm',
      profile: { displayName: 'Orders Demo', selectedCity: 'Bengaluru' },
      consentToken: cityChangeConsentToken(currentState),
      confirmed: false,
    });
    expect(cityChange.accepted).toBe(true);

    fireEvent.click(
      within(history).getByRole('button', {
        name: 'Reorder items from demo-order-history-test',
      }),
    );
    expect(
      within(history).getByText(/rechecked against your latest city, cart, and catalog/i),
    ).toBeInTheDocument();
    expect(
      within(
        within(history).getByRole('region', {
          name: 'Reorder results for demo-order-history-test',
        }),
      ).getByText(/outside your active city \(Bengaluru\)/),
    ).toBeInTheDocument();
    expect(owner.getState().cart).toEqual([]);
    expect(owner.getState().orders).toEqual([order]);
  });
});
