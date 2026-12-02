import {
  selectCartSummary,
  type CartError,
  type CartSummary,
  type CartLineSummary,
  type CartRestaurantGroup,
} from '../cart';
import type { Catalog } from '../catalog';
import { calculateCheckoutPricing } from '../pricing';
import type { CheckoutPricing } from '../pricing';
import type {
  AppStateCommandHandler,
  CheckoutCommitIntent,
  CanonicalAppState,
} from '../../state/appStateOwner';
import type {
  CartLine,
  FictionalAddress,
  SampleCity,
  SessionOrder,
} from '../../state/sessionStore';

export const PAYMENT_FAILURE_MESSAGE =
  'Payment failed. Your cart is unchanged. You can try again.';

export interface CheckoutAddressInput {
  houseOrBuilding: string;
  streetOrLocality: string;
}

export interface CheckoutError {
  code:
    | CartError['code']
    | 'no-eligible-items'
    | 'invalid-address'
    | 'invalid-city'
    | 'invalid-outcome'
    | 'invalid-order-metadata'
    | 'pricing-error';
  message: string;
  path?: string;
}

export type CheckoutResult<T> =
  | { success: true; value: T }
  | { success: false; error: CheckoutError };

export interface CheckoutReview {
  summary: CartSummary;
  pricing: CheckoutPricing;
}

export type SimulatedCheckoutResult =
  | {
      outcome: 'failure';
      message: string;
      pricing: CheckoutPricing;
    }
  | {
      outcome: 'success';
      order: SessionOrder;
      remainingCart: CartLine[];
      pricing: CheckoutPricing;
    };

export interface SimulatedCheckoutInput {
  cart: readonly CartLine[];
  catalog: Catalog;
  address: CheckoutAddressInput;
  city: SampleCity;
  outcome: unknown;
  orderId?: string;
  createdAt?: string;
}

export type CheckoutCommandValue =
  | { kind: 'payment-failure'; message: string; pricing: CheckoutPricing }
  | { kind: 'checkout-success'; order: SessionOrder; pricing: CheckoutPricing }
  | { kind: 'checkout-error'; message: string };

function failure<T = never>(
  code: CheckoutError['code'],
  message: string,
  path?: string,
): CheckoutResult<T> {
  return { success: false, error: { code, message, ...(path ? { path } : {}) } };
}

function groupLines(
  lines: readonly CartLineSummary[],
  eligibility: CartRestaurantGroup['eligibility'],
): CartRestaurantGroup[] {
  const grouped = new Map<string, CartLineSummary[]>();
  for (const line of lines) {
    const restaurantId = line.line.restaurantId;
    const restaurantLines = grouped.get(restaurantId) ?? [];
    restaurantLines.push(line);
    grouped.set(restaurantId, restaurantLines);
  }

  return [...grouped].map(([restaurantId, restaurantLines]) => ({
    restaurantId,
    restaurantName: restaurantLines[0].restaurant.name,
    eligibility,
    lines: restaurantLines,
    subtotalPaise: restaurantLines.reduce(
      (subtotal, line) => subtotal + line.lineSubtotalPaise,
      0,
    ),
  }));
}

function isEligibleForCity(
  line: CartLineSummary,
  city: SampleCity,
  catalog: Catalog,
): boolean {
  const location = catalog.locations.find(
    (candidate) => candidate.city === city,
  );
  const currentCityRestaurant =
    location !== undefined && line.restaurant.locationId === location.id;
  const orderable =
    line.offering.availability === 'available' ||
    (line.offering.availability === 'unavailable' &&
      typeof line.line.scheduledFor === 'string' &&
      line.line.scheduledFor.trim().length > 0);

  return line.restaurant.deliveryStatus === 'delivering' &&
    currentCityRestaurant &&
    orderable;
}

export function prepareCheckout(
  cart: readonly CartLine[],
  catalog: Catalog,
  city: SampleCity,
): CheckoutResult<CheckoutReview> {
  if (
    !Array.isArray(catalog.locations) ||
    !catalog.locations.some((location) => location.city === city)
  ) {
    return failure('invalid-city', 'The selected sample city is unavailable.');
  }

  const summaryResult = selectCartSummary(cart, catalog);
  if (!summaryResult.success) {
    return { success: false, error: summaryResult.error };
  }

  const allLines = [
    ...summaryResult.value.eligibleLines,
    ...summaryResult.value.blockedLines,
  ];
  const eligibleLines = allLines.filter((line) =>
    isEligibleForCity(line, city, catalog),
  );
  const eligibleLineKeys = new Set(
    eligibleLines.map(
      ({ line }) => `${line.restaurantId}:${line.offeringId}`,
    ),
  );
  const blockedLines = allLines.filter(
    ({ line }) =>
      !eligibleLineKeys.has(`${line.restaurantId}:${line.offeringId}`),
  );
  const eligibleSubtotalPaise = eligibleLines.reduce(
    (subtotal, line) => subtotal + line.lineSubtotalPaise,
    0,
  );
  const blockedSubtotalPaise = blockedLines.reduce(
    (subtotal, line) => subtotal + line.lineSubtotalPaise,
    0,
  );
  if (
    !Number.isSafeInteger(eligibleSubtotalPaise) ||
    !Number.isSafeInteger(blockedSubtotalPaise)
  ) {
    return failure('pricing-error', 'Cart subtotal exceeds the safe integer range in paise.');
  }

  const eligibleGroups = groupLines(eligibleLines, 'eligible');
  const blockedGroups = groupLines(blockedLines, 'blocked');
  const summary: CartSummary = {
    ...summaryResult.value,
    empty: allLines.length === 0,
    canCheckout: eligibleLines.length > 0,
    groups: [...eligibleGroups, ...blockedGroups],
    eligibleGroups,
    blockedGroups,
    eligibleLines,
    blockedLines,
    eligibleSubtotalPaise,
    blockedSubtotalPaise,
  };
  if (!summary.canCheckout) {
    return failure(
      'no-eligible-items',
      'Checkout is unavailable because no cart items are eligible.',
    );
  }

  const pricingResult = calculateCheckoutPricing(
    summary.eligibleSubtotalPaise,
  );
  if (!pricingResult.success) {
    return failure('pricing-error', pricingResult.error.message);
  }

  return {
    success: true,
    value: {
      summary,
      pricing: pricingResult.value,
    },
  };
}

export function submitSimulatedCheckout(
  input: SimulatedCheckoutInput,
): CheckoutResult<SimulatedCheckoutResult> {
  const reviewResult = prepareCheckout(input.cart, input.catalog, input.city);
  if (!reviewResult.success) {
    return reviewResult;
  }
  if (
    typeof input.address.houseOrBuilding !== 'string' ||
    !input.address.houseOrBuilding.trim() ||
    typeof input.address.streetOrLocality !== 'string' ||
    !input.address.streetOrLocality.trim()
  ) {
    return failure(
      'invalid-address',
      'Enter fictional house/building and street/locality values to continue.',
    );
  }
  if (input.outcome !== 'success' && input.outcome !== 'failure') {
    return failure('invalid-outcome', 'Choose simulated Success or Failure to continue.');
  }

  if (input.outcome === 'failure') {
    return {
      success: true,
      value: {
        outcome: 'failure',
        message: PAYMENT_FAILURE_MESSAGE,
        pricing: reviewResult.value.pricing,
      },
    };
  }

  if (
    typeof input.orderId !== 'string' ||
    !input.orderId.trim() ||
    typeof input.createdAt !== 'string' ||
    !input.createdAt.trim()
  ) {
    return failure(
      'invalid-order-metadata',
      'The demo order could not be prepared. Please try again.',
    );
  }

  const { summary, pricing } = reviewResult.value;
  const address: FictionalAddress = {
    houseOrBuilding: input.address.houseOrBuilding.trim(),
    streetOrLocality: input.address.streetOrLocality.trim(),
    city: input.city,
  };
  const order: SessionOrder = {
    orderId: input.orderId,
    createdAt: input.createdAt,
    simulated: true,
    lines: summary.eligibleLines.map(({ line }) => ({ ...line })),
    address,
    subtotalPaise: pricing.subtotalPaise,
    deliveryFeePaise: pricing.deliveryFeePaise,
    taxPaise: pricing.taxPaise,
    totalPaise: pricing.totalPaise,
  };

  return {
    success: true,
    value: {
      outcome: 'success',
      order,
      remainingCart: summary.blockedLines.map(({ line }) => ({ ...line })),
      pricing,
    },
  };
}

function createOrderId(): string {
  return `demo-order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createTimestamp(): string {
  return new Date().toISOString();
}

export function createCheckoutCommandHandler(
  createMetadata: () => { orderId: string; createdAt: string } = () => ({
    orderId: createOrderId(),
    createdAt: createTimestamp(),
  }),
): AppStateCommandHandler<CheckoutCommitIntent> {
  return (
    latestState: Readonly<CanonicalAppState>,
    intent: CheckoutCommitIntent,
  ) => {
    const reject = (message: string) => ({
      kind: 'no-change' as const,
      value: { kind: 'checkout-error' as const, message },
      message,
    });

    if (!latestState.profile || !latestState.activeCity) {
      return reject('Choose a sample city before checking out.');
    }
    if (!latestState.catalog) {
      return reject(
        latestState.catalogError?.message ??
          'The sample catalog is unavailable. Checkout cannot continue.',
      );
    }
    if (!latestState.checkoutAddressDraft) {
      return reject(
        'Enter fictional house/building and street/locality values to continue.',
      );
    }

    const metadata =
      intent.outcome === 'success' ? createMetadata() : undefined;
    const result = submitSimulatedCheckout({
      cart: latestState.cart,
      catalog: latestState.catalog,
      address: latestState.checkoutAddressDraft,
      city: latestState.activeCity,
      outcome: intent.outcome,
      ...(metadata ?? {}),
    });
    if (!result.success) {
      return reject(result.error.message);
    }
    if (result.value.outcome === 'failure') {
      return {
        kind: 'no-change' as const,
        value: {
          kind: 'payment-failure' as const,
          message: result.value.message,
          pricing: result.value.pricing,
        },
      };
    }

    const successfulCheckout = result.value;
    if (
      latestState.orders.some(
        (order) => order.orderId === successfulCheckout.order.orderId,
      )
    ) {
      return reject('This demo order identifier already exists. Please try again.');
    }

    return {
      kind: 'publish' as const,
      nextState: {
        ...latestState,
        cart: successfulCheckout.remainingCart,
        orders: [...latestState.orders, successfulCheckout.order],
        checkoutAddressDraft: null,
      },
      value: {
        kind: 'checkout-success' as const,
        order: successfulCheckout.order,
        pricing: successfulCheckout.pricing,
      },
    };
  };
}
