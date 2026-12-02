import { addAvailableOffering } from '../cart';
import type { CartError, CartResult } from '../cart';
import type { Catalog } from '../catalog';
import type {
  AppStateCommandHandler,
  CanonicalAppState,
  ReorderIntent,
} from '../../state/appStateOwner';
import type { CartLine, SampleCity, SessionOrder } from '../../state/sessionStore';

export interface ReorderLineInfo {
  line: CartLine;
  restaurantName: string;
  itemName: string;
}

export interface SkippedReorderLine extends ReorderLineInfo {
  reason: string;
}

export interface ReducedReorderLine extends ReorderLineInfo {
  addedQuantity: number;
  omittedQuantity: number;
}

export interface ReorderPlan {
  cart: CartLine[];
  added: ReorderLineInfo[];
  reduced: ReducedReorderLine[];
  skipped: SkippedReorderLine[];
}

export type ReorderPlanResult =
  | { success: true; value: ReorderPlan }
  | { success: false; error: CartError };

export type ReorderCommandValue =
  | {
      kind: 'reorder-success';
      orderId: string;
      plan: ReorderPlan;
      message: string;
    }
  | { kind: 'reorder-error'; message: string };

function failure<T = never>(message: string): CartResult<T> {
  return {
    success: false,
    error: { code: 'invalid-catalog-data', message },
  };
}

function describeLine(
  line: CartLine,
  catalog: Catalog,
): { restaurantName: string; itemName: string } {
  return {
    restaurantName:
      catalog.restaurants.find((restaurant) => restaurant.id === line.restaurantId)?.name ??
      line.restaurantId,
    itemName:
      catalog.menuItems.find((item) => item.id === line.offeringId)?.name ??
      line.offeringId,
  };
}

function lineEligibilityReason(
  line: CartLine,
  city: SampleCity,
  catalog: Catalog,
): string | null {
  const restaurant = catalog.restaurants.find(
    (candidate) => candidate.id === line.restaurantId,
  );
  if (!restaurant) {
    return 'This restaurant is no longer in the current sample catalog.';
  }

  const location = catalog.locations.find((candidate) => candidate.city === city);
  if (!location) {
    return `The active city ${city} is no longer available in the current sample catalog.`;
  }
  if (restaurant.locationId !== location.id) {
    return `This restaurant is outside your active city (${city}).`;
  }
  if (restaurant.deliveryStatus !== 'delivering') {
    return 'This restaurant is not delivering right now.';
  }

  const menuSet = catalog.menuSets.find(
    (candidate) => candidate.id === restaurant.menuSetId,
  );
  const offering = catalog.menuItems.find(
    (candidate) => candidate.id === line.offeringId,
  );
  if (!menuSet?.menuItemIds.includes(line.offeringId) || !offering) {
    return 'This offering is no longer available from this restaurant in the current sample catalog.';
  }
  if (offering.availability !== 'available') {
    return 'This item is currently unavailable. Reorder does not schedule unavailable items.';
  }
  return null;
}

function summarizePlan(orderId: string, plan: ReorderPlan): string {
  const omittedQuantity = plan.reduced.reduce(
    (total, line) => total + line.omittedQuantity,
    0,
  );
  return [
    `Reorder for ${orderId} was rechecked against your latest city, cart, and catalog.`,
    `${plan.added.length} line${plan.added.length === 1 ? '' : 's'} added`,
    `${plan.skipped.length} skipped`,
    `${omittedQuantity} saved unit${omittedQuantity === 1 ? '' : 's'} omitted to respect the quantity limit.`,
    'No order was placed.',
  ].join(' ');
}

export function prepareReorder(
  order: SessionOrder,
  currentCart: readonly CartLine[],
  catalog: Catalog,
  activeCity: SampleCity,
): ReorderPlanResult {
  const location = catalog.locations.find(
    (candidate) => candidate.city === activeCity,
  );
  if (!location) {
    return failure(`The active city ${activeCity} is unavailable in the current sample catalog.`);
  }

  const plan: ReorderPlan = {
    cart: currentCart.map((line) => ({ ...line })),
    added: [],
    reduced: [],
    skipped: [],
  };

  for (const savedLine of order.lines) {
    const line = { ...savedLine };
    const lineInfo = { line, ...describeLine(line, catalog) };
    const reason = lineEligibilityReason(line, activeCity, catalog);
    if (reason) {
      plan.skipped.push({ ...lineInfo, reason });
      continue;
    }

    const existing = plan.cart.find(
      (cartLine) =>
        cartLine.restaurantId === line.restaurantId &&
        cartLine.offeringId === line.offeringId,
    );
    const capacity = 6 - (existing?.quantity ?? 0);
    if (capacity === 0) {
      plan.skipped.push({
        ...lineInfo,
        reason: 'This cart line is already at the maximum quantity of 6.',
      });
      continue;
    }

    const quantityToAdd = Math.min(line.quantity, capacity);
    let nextCart = plan.cart;
    let addError: CartError | null = null;
    for (let quantity = 0; quantity < quantityToAdd; quantity += 1) {
      const addResult = addAvailableOffering(
        nextCart,
        line.restaurantId,
        line.offeringId,
        catalog,
      );
      if (!addResult.success) {
        addError = addResult.error;
        break;
      }
      nextCart = addResult.value;
    }
    if (addError) {
      plan.skipped.push({
        ...lineInfo,
        reason: `This item could not be added to its current cart line: ${addError.message}`,
      });
      continue;
    }

    plan.cart = nextCart;
    plan.added.push({
      line: {
        restaurantId: line.restaurantId,
        offeringId: line.offeringId,
        quantity: quantityToAdd,
      },
      restaurantName: lineInfo.restaurantName,
      itemName: lineInfo.itemName,
    });
    if (quantityToAdd < line.quantity) {
      plan.reduced.push({
        ...lineInfo,
        addedQuantity: quantityToAdd,
        omittedQuantity: line.quantity - quantityToAdd,
      });
    }
  }

  return { success: true, value: plan };
}

export function createReorderCommandHandler(): AppStateCommandHandler<ReorderIntent> {
  return (
    latestState: Readonly<CanonicalAppState>,
    intent: ReorderIntent,
  ) => {
    const reject = (message: string) => ({
      kind: 'no-change' as const,
      value: { kind: 'reorder-error' as const, message },
      message,
    });

    if (!latestState.profile || !latestState.activeCity) {
      return reject('Choose a sample city before reordering items.');
    }
    if (!latestState.catalog) {
      return reject(
        latestState.catalogError?.message ??
          'The sample catalog is unavailable. Reorder cannot continue.',
      );
    }
    const order = latestState.orders.find(
      (candidate) => candidate.orderId === intent.orderId,
    );
    if (!order) {
      return reject('This order is no longer in the current session history.');
    }

    const planResult = prepareReorder(
      order,
      latestState.cart,
      latestState.catalog,
      latestState.activeCity,
    );
    if (!planResult.success) {
      return reject(planResult.error.message);
    }

    const plan = planResult.value;
    return {
      kind: 'publish' as const,
      nextState: {
        ...latestState,
        cart: plan.cart,
      },
      value: {
        kind: 'reorder-success' as const,
        orderId: order.orderId,
        plan,
        message: summarizePlan(order.orderId, plan),
      },
    };
  };
}
