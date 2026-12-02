import { describe, expect, it } from 'vitest';
import {
  addAvailableOffering,
  type CartResult,
  decreaseCartLine,
  increaseCartLine,
  MAX_CART_QUANTITY,
  removeCartLine,
  scheduleUnavailableOffering,
  selectCartSummary,
} from '../../domain/cart';
import type { Catalog, CatalogMenuItem, CatalogRestaurant } from '../../domain/catalog';
import { createSessionStore, type CartLine } from '../../state/sessionStore';

const availableOffering: CatalogMenuItem = {
  id: 'item-available',
  name: 'Sample Dosa',
  description: 'Fictional available sample.',
  priceInr: 100,
  dietaryClass: 'vegetarian',
  popularityTier: 'Popular',
  availability: 'available',
};

const unavailableOffering: CatalogMenuItem = {
  id: 'item-unavailable',
  name: 'Sample Pongal',
  description: 'Fictional unavailable sample.',
  priceInr: 125,
  dietaryClass: 'vegetarian',
  popularityTier: 'Regular',
  availability: 'unavailable',
};

const secondOffering: CatalogMenuItem = {
  id: 'item-second',
  name: 'Sample Curry',
  description: 'Another fictional sample.',
  priceInr: 200,
  dietaryClass: 'non-vegetarian',
  popularityTier: 'Regular',
  availability: 'available',
};

const restaurantA: CatalogRestaurant = {
  id: 'restaurant-a',
  locationId: 'chennai',
  name: 'A Sample Restaurant',
  description: 'Fictional sample.',
  cuisine: 'South Indian',
  deliveryStatus: 'delivering',
  popularityTier: 'Popular',
  menuSetId: 'shared-menu',
};

const restaurantB: CatalogRestaurant = {
  ...restaurantA,
  id: 'restaurant-b',
  name: 'B Sample Restaurant',
  deliveryStatus: 'not-delivering',
};

function catalogWith(
  options: {
    restaurants?: CatalogRestaurant[];
    menuItemIds?: string[];
    menuItems?: CatalogMenuItem[];
    menuSetId?: string;
  } = {},
): Catalog {
  const restaurants = options.restaurants ?? [restaurantA, restaurantB];
  const menuItems = options.menuItems ?? [
    availableOffering,
    unavailableOffering,
    secondOffering,
  ];
  return {
    version: 1,
    locations: [],
    restaurants: restaurants.map((restaurant) => ({
      ...restaurant,
      ...(options.menuSetId ? { menuSetId: options.menuSetId } : {}),
    })),
    menuItems,
    menuSets: [
      {
        id: 'shared-menu',
        menuItemIds: options.menuItemIds ?? menuItems.map((item) => item.id),
      },
    ],
  };
}

function valueOf<T>(result: CartResult<T>): T {
  if (!result.success) {
    throw new Error(`Expected success, got ${result.error.code}.`);
  }
  return result.value;
}

function errorCode<T>(result: CartResult<T>): string | undefined {
  return result.success ? undefined : result.error.code;
}

describe('cart operations', () => {
  it('adds available offerings at quantity one without mutating the input', () => {
    const input: CartLine[] = [];

    const result = addAvailableOffering(input, restaurantA.id, availableOffering.id, catalogWith());

    expect(valueOf(result)).toEqual([
      { restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 1 },
    ]);
    expect(input).toEqual([]);
  });

  it('rejects a regular add for unavailable offerings', () => {
    const result = addAvailableOffering(
      [],
      restaurantA.id,
      unavailableOffering.id,
      catalogWith(),
    );

    expect(errorCode(result)).toBe('unavailable-offering');
  });

  it('treats a repeated available add as an increase and enforces the same six-item cap', () => {
    const catalog = catalogWith();
    let cart: CartLine[] = [];
    for (let quantity = 0; quantity < MAX_CART_QUANTITY; quantity += 1) {
      cart = valueOf(
        addAvailableOffering(cart, restaurantA.id, availableOffering.id, catalog),
      );
    }

    expect(cart[0].quantity).toBe(MAX_CART_QUANTITY);
    expect(
      errorCode(addAvailableOffering(cart, restaurantA.id, availableOffering.id, catalog)),
    ).toBe('quantity-limit');
  });

  it('schedules unavailable offerings with the exact caller-provided display metadata', () => {
    const callerDate = '  Fri, 21 November (display only)  ';

    const result = scheduleUnavailableOffering(
      [],
      restaurantA.id,
      unavailableOffering.id,
      callerDate,
      catalogWith(),
    );

    expect(valueOf(result)).toEqual([
      {
        restaurantId: restaurantA.id,
        offeringId: unavailableOffering.id,
        quantity: 1,
        scheduledFor: callerDate,
      },
    ]);
  });

  it('rejects blank schedule metadata and does not schedule an available offering', () => {
    const blankDate = scheduleUnavailableOffering(
      [],
      restaurantA.id,
      unavailableOffering.id,
      '   ',
      catalogWith(),
    );
    const availableItem = scheduleUnavailableOffering(
      [],
      restaurantA.id,
      availableOffering.id,
      'tomorrow',
      catalogWith(),
    );

    expect(errorCode(blankDate)).toBe('invalid-schedule-date');
    expect(errorCode(availableItem)).toBe('offering-available');
  });

  it('increases quantities to six, rejects a seventh, then decreases and removes at one', () => {
    const catalog = catalogWith();
    let cart = valueOf(
      addAvailableOffering([], restaurantA.id, availableOffering.id, catalog),
    );
    for (let quantity = 1; quantity < MAX_CART_QUANTITY; quantity += 1) {
      cart = valueOf(increaseCartLine(cart, restaurantA.id, availableOffering.id, catalog));
    }

    expect(cart[0].quantity).toBe(MAX_CART_QUANTITY);
    expect(errorCode(increaseCartLine(cart, restaurantA.id, availableOffering.id, catalog))).toBe(
      'quantity-limit',
    );
    cart = valueOf(decreaseCartLine(cart, restaurantA.id, availableOffering.id, catalog));
    expect(cart[0].quantity).toBe(MAX_CART_QUANTITY - 1);
    for (let quantity = MAX_CART_QUANTITY - 1; quantity > 1; quantity -= 1) {
      cart = valueOf(decreaseCartLine(cart, restaurantA.id, availableOffering.id, catalog));
    }
    expect(
      valueOf(decreaseCartLine(cart, restaurantA.id, availableOffering.id, catalog)),
    ).toEqual([]);
  });

  it('supports explicit removal and reports missing lines', () => {
    const cart = [
      { restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 2 },
    ];

    expect(valueOf(removeCartLine(cart, restaurantA.id, availableOffering.id))).toEqual([]);
    expect(errorCode(removeCartLine(cart, restaurantB.id, availableOffering.id))).toBe(
      'line-not-found',
    );
    expect(errorCode(decreaseCartLine([], restaurantA.id, availableOffering.id, catalogWith()))).toBe(
      'line-not-found',
    );
  });

  it('supports multiple restaurants and groups them in deterministic identifier order', () => {
    const catalog = catalogWith();
    const cart = valueOf(
      addAvailableOffering([], restaurantB.id, availableOffering.id, catalog),
    );
    const mixed = valueOf(
      addAvailableOffering(cart, restaurantA.id, secondOffering.id, catalog),
    );

    const summary = valueOf(selectCartSummary(mixed, catalog));

    expect(summary.groups.map((group) => group.restaurantId)).toEqual([
      restaurantA.id,
      restaurantB.id,
    ]);
    expect(summary.groups.map((group) => group.eligibility)).toEqual(['eligible', 'blocked']);
    expect(mixed).toHaveLength(2);
  });

  it('marks an all-eligible cart payable with its complete eligible subtotal', () => {
    const cart: CartLine[] = [
      { restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 2 },
    ];

    const summary = valueOf(selectCartSummary(cart, catalogWith()));

    expect(summary.canCheckout).toBe(true);
    expect(summary.eligibleSubtotalPaise).toBe(20_000);
    expect(summary.eligibleLines).toHaveLength(1);
    expect(summary.blockedLines).toEqual([]);
  });

  it('derives eligible and blocked groups from current delivery status and excludes blocked totals', () => {
    const catalog = catalogWith();
    const cart: CartLine[] = [
      { restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 2 },
      { restaurantId: restaurantB.id, offeringId: secondOffering.id, quantity: 3 },
    ];

    const summary = valueOf(selectCartSummary(cart, catalog));

    expect(summary.eligibleSubtotalPaise).toBe(20_000);
    expect(summary.blockedSubtotalPaise).toBe(60_000);
    expect(summary.eligibleGroups.map((group) => group.restaurantId)).toEqual([restaurantA.id]);
    expect(summary.blockedGroups.map((group) => group.restaurantId)).toEqual([restaurantB.id]);
    expect(summary.canCheckout).toBe(true);
    expect(summary.blockedLines[0].lineSubtotalPaise).toBe(60_000);
  });

  it('retains blocked-only cart lines while reporting no checkout eligibility', () => {
    const cart: CartLine[] = [
      { restaurantId: restaurantB.id, offeringId: availableOffering.id, quantity: 1 },
    ];
    const summary = valueOf(selectCartSummary(cart, catalogWith()));

    expect(summary.canCheckout).toBe(false);
    expect(summary.eligibleSubtotalPaise).toBe(0);
    expect(summary.blockedLines).toHaveLength(1);
    expect(summary.groups[0].lines[0].line).toEqual(cart[0]);
    expect(cart).toEqual([
      { restaurantId: restaurantB.id, offeringId: availableOffering.id, quantity: 1 },
    ]);
  });

  it('returns an empty summary for an empty cart', () => {
    const summary = valueOf(selectCartSummary([], catalogWith()));

    expect(summary.empty).toBe(true);
    expect(summary.canCheckout).toBe(false);
    expect(summary.eligibleSubtotalPaise).toBe(0);
    expect(summary.groups).toEqual([]);
  });
});

describe('catalog and total safety', () => {
  it('rejects missing restaurants, menu sets, offerings, and shared-menu membership', () => {
    const missingRestaurant = selectCartSummary(
      [{ restaurantId: 'missing', offeringId: availableOffering.id, quantity: 1 }],
      catalogWith(),
    );
    const missingMenuSet = selectCartSummary(
      [{ restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 1 }],
      catalogWith({ menuSetId: 'not-present' }),
    );
    const missingOffering = selectCartSummary(
      [{ restaurantId: restaurantA.id, offeringId: 'not-present', quantity: 1 }],
      catalogWith(),
    );
    const notInSharedMenu = selectCartSummary(
      [{ restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 1 }],
      catalogWith({ menuItemIds: [unavailableOffering.id, secondOffering.id] }),
    );

    expect(errorCode(missingRestaurant)).toBe('catalog-relationship-missing');
    expect(errorCode(missingMenuSet)).toBe('catalog-relationship-missing');
    expect(errorCode(missingOffering)).toBe('catalog-relationship-missing');
    expect(errorCode(notInSharedMenu)).toBe('catalog-relationship-missing');
  });

  it('never infers eligibility when a delivery status is missing or invalid', () => {
    const invalidRestaurant = {
      ...restaurantA,
      deliveryStatus: undefined,
    } as unknown as CatalogRestaurant;
    const result = selectCartSummary(
      [{ restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 1 }],
      catalogWith({ restaurants: [invalidRestaurant] }),
    );

    expect(errorCode(result)).toBe('invalid-catalog-data');
  });

  it('rejects unsafe INR prices and line subtotals', () => {
    const unsafePrice = {
      ...availableOffering,
      priceInr: Number.MAX_SAFE_INTEGER,
    };
    const badPriceResult = selectCartSummary(
      [{ restaurantId: restaurantA.id, offeringId: unsafePrice.id, quantity: 1 }],
      catalogWith({ menuItems: [unsafePrice] }),
    );

    const lineOverflowPrice = {
      ...availableOffering,
      priceInr: 45035996273705,
    };
    const lineOverflowResult = selectCartSummary(
      [{ restaurantId: restaurantA.id, offeringId: lineOverflowPrice.id, quantity: 3 }],
      catalogWith({ menuItems: [lineOverflowPrice] }),
    );

    expect(errorCode(badPriceResult)).toBe('unsafe-price');
    expect(errorCode(lineOverflowResult)).toBe('unsafe-total');
  });

  it('rejects aggregate subtotal overflow even when each line remains safe', () => {
    const largeA = {
      ...availableOffering,
      priceInr: 45035996273705,
    };
    const largeB = {
      ...secondOffering,
      priceInr: 45035996273705,
    };
    const result = selectCartSummary(
      [
        { restaurantId: restaurantA.id, offeringId: largeA.id, quantity: 1 },
        { restaurantId: restaurantB.id, offeringId: largeB.id, quantity: 1 },
      ],
      catalogWith({
        menuItems: [largeA, largeB],
        restaurants: [restaurantA, { ...restaurantB, deliveryStatus: 'delivering' }],
      }),
    );

    expect(errorCode(result)).toBe('unsafe-total');
  });

  it('rejects malformed or duplicate cart lines rather than calculating payable defaults', () => {
    const sparseCart = new Array(1) as CartLine[];
    const invalidQuantity = selectCartSummary(
      [{ restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 7 }],
      catalogWith(),
    );
    const sparseResult = selectCartSummary(sparseCart, catalogWith());
    const duplicateLine = selectCartSummary(
      [
        { restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 1 },
        { restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 1 },
      ],
      catalogWith(),
    );

    expect(errorCode(invalidQuantity)).toBe('invalid-cart');
    expect(errorCode(sparseResult)).toBe('invalid-cart');
    expect(errorCode(duplicateLine)).toBe('invalid-cart');
  });
});

describe('session cart recovery through the T4 adapter', () => {
  it('recovers missing and malformed cart data to an empty cart that can accept new lines', () => {
    const values = new Map<string, string>();
    const storage: Storage = {
      get length() {
        return values.size;
      },
      clear: () => values.clear(),
      getItem: (key) => values.get(key) ?? null,
      key: (index) => [...values.keys()][index] ?? null,
      removeItem: (key) => values.delete(key),
      setItem: (key, value) => values.set(key, value),
    };
    const store = createSessionStore(() => storage);

    const missing = store.read('cart');
    expect(missing.value).toEqual([]);
    expect(missing.notice).toBe('missing');

    values.set('mealmap:session:cart', '{broken');
    const malformed = store.read('cart');
    expect(malformed.value).toEqual([]);
    expect(malformed.notice).toBe('malformed');

    values.set(
      'mealmap:session:cart',
      JSON.stringify({
        domain: 'cart',
        version: 1,
        data: [{ restaurantId: restaurantA.id, offeringId: availableOffering.id, quantity: 7 }],
      }),
    );
    const corruptShape = store.read('cart');
    expect(corruptShape.value).toEqual([]);
    expect(corruptShape.notice).toBe('malformed');

    const recoveredCart = valueOf(
      addAvailableOffering(corruptShape.value, restaurantA.id, availableOffering.id, catalogWith()),
    );
    expect(recoveredCart).toHaveLength(1);
  });
});
