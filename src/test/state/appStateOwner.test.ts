import { describe, expect, it, vi } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import { createAppStateOwner } from '../../state/appStateOwner';
import type {
  AppStateCommandHandlers,
  CanonicalAppState,
  CityConfirmIntent,
  CheckoutCommitIntent,
  ReorderIntent,
} from '../../state/appStateOwner';
import { cityChangeConsentToken } from '../../state/appStateOwner';
import { createSessionStore } from '../../state/sessionStore';

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function newOwner(
  commandHandlers?: AppStateCommandHandlers,
  storage = new MemoryStorage(),
) {
  return {
    owner: createAppStateOwner({
      store: createSessionStore(() => storage),
      catalog: getCatalog(),
      commandHandlers,
    }),
    storage,
  };
}

function seedCanonicalState(owner: ReturnType<typeof createAppStateOwner>): void {
  expect(owner.setProfile({ displayName: 'Demo diner', selectedCity: 'Chennai' }).accepted).toBe(true);
  expect(
    owner.setCart([{ restaurantId: 'restaurant-001', offeringId: 'masala-dosa', quantity: 2 }]).accepted,
  ).toBe(true);
  expect(
    owner.setCheckoutAddressDraft({
      houseOrBuilding: 'Fictional building',
      streetOrLocality: 'Sample locality',
    }).accepted,
  ).toBe(true);
}

describe('canonical app-state owner', () => {
  it('hydrates validated profile, cart, orders, and catalog into one defensive snapshot', () => {
    const storage = new MemoryStorage();
    const store = createSessionStore(() => storage);
    store.write('profile', { displayName: 'Demo diner', selectedCity: 'Chennai' });
    store.write('cart', [{ restaurantId: 'restaurant-001', offeringId: 'masala-dosa', quantity: 2 }]);
    const owner = createAppStateOwner({ store, catalog: getCatalog() });

    const snapshot = owner.getState();
    expect(snapshot).toMatchObject({
      profile: { displayName: 'Demo diner', selectedCity: 'Chennai' },
      activeCity: 'Chennai',
      cart: [{ quantity: 2 }],
      checkoutAddressDraft: null,
      catalog: { version: 1 },
      catalogError: null,
    });

    snapshot.cart[0].quantity = 1;
    snapshot.catalog?.locations.pop();
    expect(owner.getState().cart[0].quantity).toBe(2);
    expect(owner.getState().catalog?.locations).toHaveLength(10);
  });

  it('rejects invalid catalog and invalid domain updates without publishing them', () => {
    const { owner } = newOwner();
    const original = owner.getState();

    expect(owner.setCatalog({ version: 99 })).toMatchObject({
      accepted: false,
      error: 'invalid-state',
    });
    expect(owner.setCart([{ restaurantId: '', offeringId: 'item-1', quantity: 8 }])).toMatchObject({
      accepted: false,
      error: 'invalid-state',
    });
    expect(owner.getState()).toEqual(original);
  });

  it('starts with an unavailable catalog and a validation error instead of trusting bad input', () => {
    const owner = createAppStateOwner({
      store: createSessionStore(() => new MemoryStorage()),
      catalog: { version: 99 },
    });

    expect(owner.getState()).toMatchObject({
      catalog: null,
      catalogError: { code: 'invalid-catalog' },
    });
  });

  it('keeps canonical city changes on the intent command path', () => {
    const { owner } = newOwner();
    seedCanonicalState(owner);
    const before = owner.getState();

    expect(
      owner.setProfile({ displayName: 'Demo diner', selectedCity: 'Kochi' }),
    ).toMatchObject({
      accepted: false,
      changed: false,
      error: 'city-change-requires-command',
    });
    expect(owner.getState()).toEqual(before);
  });

  it('keeps checkout address drafts in memory and never creates a storage key for them', () => {
    const { owner, storage } = newOwner();
    seedCanonicalState(owner);

    expect([...Array(storage.length)].map((_, index) => storage.key(index))).toEqual(
      expect.arrayContaining(['mealmap:session:profile', 'mealmap:session:cart']),
    );
    expect(
      [...Array(storage.length)].some((_, index) =>
        storage.key(index)?.includes('address'),
      ),
    ).toBe(false);
    expect(owner.getState().checkoutAddressDraft).toEqual({
      houseOrBuilding: 'Fictional building',
      streetOrLocality: 'Sample locality',
    });
  });

  it('routes city-confirm intent to a handler with the latest state and publishes one complete transition', () => {
    let seen: CanonicalAppState | undefined;
    const handler = vi.fn(
      (state: Readonly<CanonicalAppState>, intent: CityConfirmIntent) => {
        seen = structuredClone(state);
        return {
          kind: 'publish' as const,
          nextState: {
            ...state,
            profile: intent.profile,
            activeCity: intent.profile.selectedCity,
            cart: [],
            checkoutAddressDraft: null,
          },
          value: 'test-transition',
        };
      },
    );
    const { owner } = newOwner({ cityConfirm: handler });
    seedCanonicalState(owner);
    const consentToken = cityChangeConsentToken(owner.getState());
    const listener = vi.fn();
    owner.subscribe(listener);

    const result = owner.commitCityConfirm({
      kind: 'city-confirm',
      profile: { displayName: 'Demo diner', selectedCity: 'Kochi' },
      consentToken,
      confirmed: true,
    });

    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({
        activeCity: 'Chennai',
        cart: [expect.objectContaining({ quantity: 2 })],
        checkoutAddressDraft: {
          houseOrBuilding: 'Fictional building',
          streetOrLocality: 'Sample locality',
        },
      }),
      {
        kind: 'city-confirm',
        profile: { displayName: 'Demo diner', selectedCity: 'Kochi' },
        consentToken,
        confirmed: true,
      },
    );
    expect(seen?.cart).toHaveLength(1);
    expect(result).toMatchObject({
      accepted: true,
      changed: true,
      value: 'test-transition',
      state: {
        activeCity: 'Kochi',
        cart: [],
        checkoutAddressDraft: null,
      },
    });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ activeCity: 'Kochi' }));
  });

  it('passes only checkout and reorder intents while handlers read current canonical state', () => {
    const seen: CanonicalAppState[] = [];
    const checkout = vi.fn((state: Readonly<CanonicalAppState>, intent: CheckoutCommitIntent) => {
      seen.push(structuredClone(state));
      return { kind: 'no-change' as const, value: intent.outcome };
    });
    const reorder = vi.fn((state: Readonly<CanonicalAppState>, intent: ReorderIntent) => {
      seen.push(structuredClone(state));
      return { kind: 'no-change' as const, value: intent.orderId };
    });
    const { owner } = newOwner({ checkout, reorder });
    seedCanonicalState(owner);
    owner.setCart([{ restaurantId: 'restaurant-003', offeringId: 'masala-dosa', quantity: 4 }]);

    const checkoutResult = owner.commitCheckout({ kind: 'checkout', outcome: 'failure' });
    const reorderResult = owner.commitReorder({ kind: 'reorder', orderId: 'order-1' });

    expect(checkoutResult).toMatchObject({ accepted: true, changed: false, value: 'failure' });
    expect(reorderResult).toMatchObject({ accepted: true, changed: false, value: 'order-1' });
    expect(seen).toHaveLength(2);
    expect(seen[0].cart).toEqual([
      { restaurantId: 'restaurant-003', offeringId: 'masala-dosa', quantity: 4 },
    ]);
    expect(seen[0].checkoutAddressDraft?.streetOrLocality).toBe('Sample locality');
    expect(seen[1].orders).toEqual([]);
    expect(checkout).toHaveBeenCalledWith(
      expect.objectContaining({ cart: seen[0].cart }),
      { kind: 'checkout', outcome: 'failure' },
    );
    expect(reorder).toHaveBeenCalledWith(
      expect.objectContaining({ cart: seen[1].cart }),
      { kind: 'reorder', orderId: 'order-1' },
    );
  });

  it('does not silently implement commands whose separate task handlers are not supplied', () => {
    const { owner } = newOwner();
    const before = owner.getState();

    expect(owner.commitCheckout({ kind: 'checkout', outcome: 'success' })).toMatchObject({
      accepted: false,
      changed: false,
      error: 'command-unavailable',
    });
    expect(owner.getState()).toEqual(before);
  });

  it('keeps the canonical state usable when session storage is unavailable', () => {
    const owner = createAppStateOwner({
      store: createSessionStore(() => undefined),
      catalog: getCatalog(),
    });

    const result = owner.setProfile({ displayName: 'Demo diner', selectedCity: 'Chennai' });

    expect(result.accepted).toBe(true);
    expect(result.state.activeCity).toBe('Chennai');
    expect(owner.getState().profile?.displayName).toBe('Demo diner');
  });
});
