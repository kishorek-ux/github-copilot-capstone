import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  createSessionStore,
  type CartLine,
  type DemoProfile,
  type ItemFeedbackById,
  type ItemLikes,
  type SessionDomain,
  type SessionOrder,
  type SessionState,
} from '../../state/sessionStore';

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

const validValues: { [D in SessionDomain]: SessionState[D] } = {
  profile: {
    displayName: 'Demo diner',
    selectedCity: 'Chennai',
    dietaryPreference: 'vegetarian',
  } satisfies DemoProfile,
  cart: [
    { restaurantId: 'restaurant-1', offeringId: 'offering-1', quantity: 2 },
  ] satisfies CartLine[],
  likes: { 'item-1': 'liked' } satisfies ItemLikes,
  restaurantFavorites: ['restaurant-1'],
  feedback: { 'item-1': { rating: 5, comment: 'Sample comment' } } satisfies ItemFeedbackById,
  orders: [
    {
      orderId: 'order-1',
      createdAt: 'sample timestamp',
      simulated: true,
      lines: [{ restaurantId: 'restaurant-1', offeringId: 'offering-1', quantity: 1 }],
      address: {
        houseOrBuilding: 'Fictional building',
        streetOrLocality: 'Sample locality',
        city: 'Chennai',
      },
      subtotalPaise: 10000,
      deliveryFeePaise: 100,
      taxPaise: 250,
      totalPaise: 10350,
    } satisfies SessionOrder,
  ],
};

const domains = ['profile', 'cart', 'likes', 'restaurantFavorites', 'feedback', 'orders'] as const;

function keyFor(domain: SessionDomain): string {
  return `mealmap:session:${domain}`;
}

function storageFailure(): DOMException {
  return new DOMException('Storage is unavailable', 'SecurityError');
}

function invalidValue(domain: SessionDomain): unknown {
  switch (domain) {
    case 'profile':
      return { displayName: 'Name', selectedCity: 'Atlantis' };
    case 'cart':
      return [{ restaurantId: 'restaurant-1', offeringId: 'offering-1', quantity: 7 }];
    case 'likes':
      return { 'item-1': 'love' };
    case 'restaurantFavorites':
      return ['restaurant-1', 'restaurant-1'];
    case 'feedback':
      return { 'item-1': { rating: 6 } };
    case 'orders':
      return [{ ...validValues.orders[0], paymentCard: 'not approved' }];
  }
}

function freshStore(storage = new MemoryStorage()) {
  return { store: createSessionStore(() => storage), storage };
}

describe('sessionStore recovery for each domain', () => {
  it.each(domains)('recovers missing %s to its safe default with a notice', (domain) => {
    const { store } = freshStore();

    const result = store.read(domain);

    expect(result.value).toEqual(
      domain === 'profile' ? null : domain === 'cart' || domain === 'orders' || domain === 'restaurantFavorites' ? [] : {},
    );
    expect(result.notice).toBe('missing');
    expect(result.persistence).toBe('session');
  });

  it.each(domains)('recovers malformed %s content with a notice', (domain) => {
    const { store, storage } = freshStore();
    storage.setItem(keyFor(domain), '{not valid json');

    const result = store.read(domain);

    expect(result.notice).toBe('malformed');
    expect(result.persistence).toBe('session');
    expect(result.value).toEqual(
      domain === 'profile' ? null : domain === 'cart' || domain === 'orders' || domain === 'restaurantFavorites' ? [] : {},
    );
  });

  it.each(domains)('recovers semantically invalid persisted %s data', (domain) => {
    const { store, storage } = freshStore();
    storage.setItem(
      keyFor(domain),
      JSON.stringify({ domain, version: 1, data: invalidValue(domain) }),
    );

    const result = store.read(domain);

    expect(result.notice).toBe('malformed');
    expect(result.value).toEqual(
      domain === 'profile' ? null : domain === 'cart' || domain === 'orders' || domain === 'restaurantFavorites' ? [] : {},
    );
  });

  it.each(domains)('recovers incompatible-version %s content with a notice', (domain) => {
    const { store, storage } = freshStore();
    storage.setItem(keyFor(domain), JSON.stringify({ domain, version: 2, data: validValues[domain] }));

    const result = store.read(domain);

    expect(result.notice).toBe('incompatible-version');
    expect(result.persistence).toBe('session');
  });

  it.each(domains)('uses memory-only state when %s storage access throws', (domain) => {
    const blockedStorage = new MemoryStorage();
    vi.spyOn(blockedStorage, 'getItem').mockImplementation(() => {
      throw storageFailure();
    });
    vi.spyOn(blockedStorage, 'setItem').mockImplementation(() => {
      throw storageFailure();
    });
    const unavailableStore = createSessionStore(() => blockedStorage);

    const recovered = unavailableStore.read(domain);
    expect(recovered.notice).toBe('storage-unavailable');
    expect(recovered.persistence).toBe('memory-only');

    const written = unavailableStore.write(domain, validValues[domain]);
    expect(written.accepted).toBe(true);
    expect(written.notice).toBe('storage-unavailable');
    expect(written.persistence).toBe('memory-only');

    const readAgain = unavailableStore.read(domain);
    expect(readAgain.value).toEqual(validValues[domain]);
    expect(readAgain.notice).toBe('storage-unavailable');
  });

  it.each(domains)('keeps %s writes in memory when session storage writes throw', (domain) => {
    const blockedStorage = new MemoryStorage();
    vi.spyOn(blockedStorage, 'setItem').mockImplementation(() => {
      throw storageFailure();
    });
    const unavailableStore = createSessionStore(() => blockedStorage);

    const written = unavailableStore.write(domain, validValues[domain]);

    expect(written.accepted).toBe(true);
    expect(written.notice).toBe('storage-unavailable');
    expect(written.persistence).toBe('memory-only');
    expect(unavailableStore.read(domain).value).toEqual(validValues[domain]);
  });

  it.each(domains)('uses memory-only defaults when %s storage is absent', (domain) => {
    const unavailableStore = createSessionStore(() => undefined);

    const recovered = unavailableStore.read(domain);
    expect(recovered.notice).toBe('storage-unavailable');
    expect(recovered.persistence).toBe('memory-only');

    const written = unavailableStore.write(domain, validValues[domain]);
    expect(written.accepted).toBe(true);
    expect(written.persistence).toBe('memory-only');
    expect(unavailableStore.read(domain).value).toEqual(validValues[domain]);
  });

  it.each(domains)('catches unexpected %s storage exceptions and continues in memory', (domain) => {
    const brokenStorage = new MemoryStorage();
    vi.spyOn(brokenStorage, 'getItem').mockImplementation(() => {
      throw new Error('Storage access failed');
    });
    const unavailableStore = createSessionStore(() => brokenStorage);

    expect(unavailableStore.read(domain)).toMatchObject({
      value: domain === 'profile' ? null : domain === 'cart' || domain === 'orders' || domain === 'restaurantFavorites' ? [] : {},
      notice: 'storage-unavailable',
      persistence: 'memory-only',
    });

    const written = unavailableStore.write(domain, validValues[domain]);
    expect(written.accepted).toBe(true);
    expect(written.persistence).toBe('memory-only');
    expect(unavailableStore.read(domain).value).toEqual(validValues[domain]);
  });

  it.each(domains)('accepts valid %s data in a typed versioned session envelope', (domain) => {
    const { store, storage } = freshStore();

    const result = store.write(domain, validValues[domain]);

    expect(result.accepted).toBe(true);
    expect(result.notice).toBeNull();
    expect(result.persistence).toBe('session');
    expect(JSON.parse(storage.getItem(keyFor(domain)) as string)).toEqual({
      domain,
      version: 1,
      data: validValues[domain],
    });
    expect(store.read(domain).value).toEqual(validValues[domain]);
  });

  it.each(domains)('rejects invalid %s writes without persisting them', (domain) => {
    const { store, storage } = freshStore();
    const setItem = vi.spyOn(storage, 'setItem');

    const result = store.write(domain, invalidValue(domain) as never);

    expect(result.accepted).toBe(false);
    expect(result.notice).toBe('invalid-write');
    expect(setItem).not.toHaveBeenCalled();
    expect(storage.getItem(keyFor(domain))).toBeNull();
  });
});

it('rejects blank profile names and fictional address values', () => {
  const { store, storage } = freshStore();

  const blankName = store.write('profile', {
    displayName: '  ',
    selectedCity: 'Chennai',
  });
  const blankAddress = store.write('orders', [
    {
      ...validValues.orders[0],
      address: {
        houseOrBuilding: ' ',
        streetOrLocality: 'Sample locality',
        city: 'Chennai',
      },
    },
  ]);

  expect(blankName.accepted).toBe(false);
  expect(blankName.notice).toBe('invalid-write');
  expect(blankAddress.accepted).toBe(false);
  expect(blankAddress.notice).toBe('invalid-write');
  expect(storage.getItem(keyFor('profile'))).toBeNull();
  expect(storage.getItem(keyFor('orders'))).toBeNull();
});

it('rejects duplicate cart lines and blank scheduling labels', () => {
  const { store, storage } = freshStore();
  const duplicateLines = [
    { restaurantId: 'restaurant-1', offeringId: 'offering-1', quantity: 1 },
    { restaurantId: 'restaurant-1', offeringId: 'offering-1', quantity: 2 },
  ];

  expect(store.write('cart', duplicateLines)).toMatchObject({
    accepted: false,
    notice: 'invalid-write',
  });
  expect(
    store.write('cart', [
      {
        restaurantId: 'restaurant-1',
        offeringId: 'offering-1',
        quantity: 1,
        scheduledFor: ' ',
      },
    ]),
  ).toMatchObject({ accepted: false, notice: 'invalid-write' });
  expect(storage.getItem(keyFor('cart'))).toBeNull();
});

it('rejects persisted orders without a simulation marker or a non-blank identifier', () => {
  const { store, storage } = freshStore();
  const missingMarker = {
    ...validValues.orders[0],
    simulated: undefined,
  };
  storage.setItem(
    keyFor('orders'),
    JSON.stringify({ domain: 'orders', version: 1, data: [missingMarker] }),
  );

  const noMarker = store.read('orders');
  const blankId = store.write('orders', [
    { ...validValues.orders[0], orderId: ' ' },
  ]);

  expect(noMarker.notice).toBe('malformed');
  expect(noMarker.value).toEqual([]);
  expect(blankId.accepted).toBe(false);
});

it('rejects order amounts outside the safe integer range', () => {
  const { store, storage } = freshStore();

  const result = store.write('orders', [
    { ...validValues.orders[0], totalPaise: Number.MAX_SAFE_INTEGER + 1 },
  ]);

  expect(result.accepted).toBe(false);
  expect(result.notice).toBe('invalid-write');
  expect(storage.getItem(keyFor('orders'))).toBeNull();
});

it('returns defensive copies so callers cannot mutate the adapter memory', () => {
  const { store } = freshStore();
  store.write('cart', validValues.cart);

  const readResult = store.read('cart');
  readResult.value[0].quantity = 6;

  expect(store.read('cart').value).toEqual(validValues.cart);
});

it('does not access longer-lived persistence or network APIs', () => {
  const source = readFileSync(resolve(process.cwd(), 'src/state/sessionStore.ts'), 'utf8');

  expect(source).not.toMatch(/localStorage|document\.cookie|indexedDB|fetch\(|XMLHttpRequest/);
});
