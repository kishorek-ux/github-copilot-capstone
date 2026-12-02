import type { CartLine } from '../../state/sessionStore';
import type {
  Catalog,
  CatalogMenuItem,
  CatalogMenuSet,
  CatalogRestaurant,
  DeliveryStatus,
} from '../catalog';

export const MAX_CART_QUANTITY = 6;

export type CartErrorCode =
  | 'invalid-cart'
  | 'invalid-quantity'
  | 'quantity-limit'
  | 'line-not-found'
  | 'unavailable-offering'
  | 'offering-available'
  | 'invalid-schedule-date'
  | 'schedule-conflict'
  | 'catalog-relationship-missing'
  | 'invalid-catalog-data'
  | 'unsafe-price'
  | 'unsafe-total';

export interface CartError {
  code: CartErrorCode;
  message: string;
  path?: string;
}

export type CartResult<T> =
  | { success: true; value: T }
  | { success: false; error: CartError };

export type CartEligibility = 'eligible' | 'blocked';

export interface CartLineSummary {
  line: CartLine;
  restaurant: CatalogRestaurant;
  offering: CatalogMenuItem;
  unitPricePaise: number;
  lineSubtotalPaise: number;
  eligibility: CartEligibility;
}

export interface CartRestaurantGroup {
  restaurantId: string;
  restaurantName: string;
  eligibility: CartEligibility;
  lines: CartLineSummary[];
  subtotalPaise: number;
}

export interface CartSummary {
  empty: boolean;
  canCheckout: boolean;
  groups: CartRestaurantGroup[];
  eligibleGroups: CartRestaurantGroup[];
  blockedGroups: CartRestaurantGroup[];
  eligibleLines: CartLineSummary[];
  blockedLines: CartLineSummary[];
  eligibleSubtotalPaise: number;
  blockedSubtotalPaise: number;
}

interface OfferingDetails {
  restaurant: CatalogRestaurant;
  menuSet: CatalogMenuSet;
  offering: CatalogMenuItem;
  unitPricePaise: number;
}

function success<T>(value: T): CartResult<T> {
  return { success: true, value };
}

function failure<T = never>(
  code: CartErrorCode,
  message: string,
  path?: string,
): CartResult<T> {
  return { success: false, error: { code, message, ...(path ? { path } : {}) } };
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCartLine(value: unknown): value is CartLine {
  if (!isRecord(value)) {
    return false;
  }
  const keys = Object.keys(value);
  return (
    Object.prototype.hasOwnProperty.call(value, 'restaurantId') &&
    Object.prototype.hasOwnProperty.call(value, 'offeringId') &&
    Object.prototype.hasOwnProperty.call(value, 'quantity') &&
    keys.every((key) =>
      key === 'restaurantId' ||
      key === 'offeringId' ||
      key === 'quantity' ||
      key === 'scheduledFor',
    ) &&
    isNonBlankString(value.restaurantId) &&
    isNonBlankString(value.offeringId) &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= MAX_CART_QUANTITY &&
    (!Object.prototype.hasOwnProperty.call(value, 'scheduledFor') ||
      isNonBlankString(value.scheduledFor))
  );
}

function validateCart(cart: readonly CartLine[]): CartResult<CartLine[]> {
  if (!Array.isArray(cart)) {
    return failure('invalid-cart', 'Cart lines must have valid identifiers and quantities from 1 to 6.');
  }

  const copiedCart: CartLine[] = [];
  for (let index = 0; index < cart.length; index += 1) {
    const line = cart[index];
    if (!Object.prototype.hasOwnProperty.call(cart, index) || !isCartLine(line)) {
      return failure(
        'invalid-cart',
        'Cart lines must have valid identifiers and quantities from 1 to 6.',
        `cart[${index}]`,
      );
    }
    if (
      cart.some(
        (other, otherIndex) =>
          otherIndex < index &&
          other.restaurantId === line.restaurantId &&
          other.offeringId === line.offeringId,
      )
    ) {
      return failure(
        'invalid-cart',
        'A cart may contain only one line for each restaurant offering.',
        `cart[${index}]`,
      );
    }
    copiedCart.push({ ...line });
  }
  return success(copiedCart);
}

function safePaiseForPrice(priceInr: unknown): CartResult<number> {
  if (
    typeof priceInr !== 'number' ||
    !Number.isSafeInteger(priceInr) ||
    priceInr <= 0
  ) {
    return failure('unsafe-price', 'Offering price must be a positive safe integer INR amount.');
  }
  const pricePaise = priceInr * 100;
  if (!Number.isSafeInteger(pricePaise)) {
    return failure('unsafe-price', 'Offering price cannot be represented safely in paise.');
  }
  return success(pricePaise);
}

function safeLineSubtotal(unitPricePaise: number, quantity: number): CartResult<number> {
  const subtotalPaise = unitPricePaise * quantity;
  if (!Number.isSafeInteger(subtotalPaise)) {
    return failure('unsafe-total', 'Cart line subtotal exceeds the safe integer range in paise.');
  }
  return success(subtotalPaise);
}

function safeSum(left: number, right: number): CartResult<number> {
  const sum = left + right;
  if (!Number.isSafeInteger(sum)) {
    return failure('unsafe-total', 'Cart subtotal exceeds the safe integer range in paise.');
  }
  return success(sum);
}

function uniqueReference<T extends { id: string }>(
  records: readonly T[] | undefined,
  id: string,
  path: string,
): CartResult<T> {
  if (!Array.isArray(records)) {
    return failure('invalid-catalog-data', 'Catalog relationship data is not an array.', path);
  }
  const matches = records.filter((record) => isRecord(record) && record.id === id);
  if (matches.length !== 1) {
    return failure(
      'catalog-relationship-missing',
      matches.length === 0
        ? `Catalog reference "${id}" was not found.`
        : `Catalog reference "${id}" is ambiguous.`,
      path,
    );
  }
  return success(matches[0]);
}

function resolveOffering(
  catalog: Catalog,
  restaurantId: string,
  offeringId: string,
): CartResult<OfferingDetails> {
  if (!isRecord(catalog)) {
    return failure('invalid-catalog-data', 'Catalog data is not an object.');
  }

  const restaurantResult = uniqueReference(
    catalog.restaurants,
    restaurantId,
    'restaurants',
  );
  if (!restaurantResult.success) {
    return restaurantResult;
  }
  const restaurant = restaurantResult.value;
  if (!isNonBlankString(restaurant.menuSetId)) {
    return failure(
      'catalog-relationship-missing',
      'Restaurant has no valid shared menu-set reference.',
      `restaurants.${restaurantId}.menuSetId`,
    );
  }
  if (
    restaurant.deliveryStatus !== 'delivering' &&
    restaurant.deliveryStatus !== 'not-delivering'
  ) {
    return failure(
      'invalid-catalog-data',
      'Restaurant delivery status is missing or invalid.',
      `restaurants.${restaurantId}.deliveryStatus`,
    );
  }

  const menuSetResult = uniqueReference(
    catalog.menuSets,
    restaurant.menuSetId,
    'menuSets',
  );
  if (!menuSetResult.success) {
    return menuSetResult;
  }
  const menuSet = menuSetResult.value;
  if (!Array.isArray(menuSet.menuItemIds) || !menuSet.menuItemIds.every(isNonBlankString)) {
    return failure(
      'invalid-catalog-data',
      'Shared menu-set item references are missing or invalid.',
      `menuSets.${menuSet.id}.menuItemIds`,
    );
  }
  if (!menuSet.menuItemIds.includes(offeringId)) {
    return failure(
      'catalog-relationship-missing',
      'Offering is not a member of this restaurant’s shared menu set.',
      `menuSets.${menuSet.id}.menuItemIds`,
    );
  }

  const offeringResult = uniqueReference(catalog.menuItems, offeringId, 'menuItems');
  if (!offeringResult.success) {
    return offeringResult;
  }
  const offering = offeringResult.value;
  if (offering.availability !== 'available' && offering.availability !== 'unavailable') {
    return failure(
      'invalid-catalog-data',
      'Offering availability is missing or invalid.',
      `menuItems.${offeringId}.availability`,
    );
  }
  const priceResult = safePaiseForPrice(offering.priceInr);
  if (!priceResult.success) {
    return priceResult;
  }

  return success({
    restaurant,
    menuSet,
    offering,
    unitPricePaise: priceResult.value,
  });
}

function findLineIndex(
  cart: readonly CartLine[],
  restaurantId: string,
  offeringId: string,
): number {
  return cart.findIndex(
    (line) => line.restaurantId === restaurantId && line.offeringId === offeringId,
  );
}

function validateIdentity(restaurantId: string, offeringId: string): CartResult<true> {
  if (!isNonBlankString(restaurantId) || !isNonBlankString(offeringId)) {
    return failure('catalog-relationship-missing', 'Restaurant and offering identifiers must be non-blank.');
  }
  return success(true);
}

function incrementLine(
  cart: CartLine[],
  index: number,
  details: OfferingDetails,
  requestedScheduledFor?: string,
): CartResult<CartLine[]> {
  const existing = cart[index];
  if (existing.scheduledFor !== requestedScheduledFor) {
    return failure(
      'schedule-conflict',
      'The existing cart line has different scheduling metadata; it was left unchanged.',
    );
  }
  const quantity = existing.quantity + 1;
  if (quantity > MAX_CART_QUANTITY) {
    return failure('quantity-limit', `Cart quantity cannot exceed ${MAX_CART_QUANTITY}.`);
  }
  const subtotalResult = safeLineSubtotal(details.unitPricePaise, quantity);
  if (!subtotalResult.success) {
    return subtotalResult;
  }
  return success(
    cart.map((line, lineIndex) =>
      lineIndex === index ? { ...line, quantity } : { ...line },
    ),
  );
}

/** Add an available offering, or increase its existing unscheduled line. */
export function addAvailableOffering(
  cart: readonly CartLine[],
  restaurantId: string,
  offeringId: string,
  catalog: Catalog,
): CartResult<CartLine[]> {
  const identityResult = validateIdentity(restaurantId, offeringId);
  if (!identityResult.success) {
    return identityResult;
  }
  const cartResult = validateCart(cart);
  if (!cartResult.success) {
    return cartResult;
  }
  const detailsResult = resolveOffering(catalog, restaurantId, offeringId);
  if (!detailsResult.success) {
    return detailsResult;
  }
  const details = detailsResult.value;
  if (details.offering.availability !== 'available') {
    return failure('unavailable-offering', 'Unavailable offerings must be explicitly scheduled.');
  }

  const index = findLineIndex(cartResult.value, restaurantId, offeringId);
  if (index >= 0) {
    return incrementLine(cartResult.value, index, details);
  }
  const line: CartLine = { restaurantId, offeringId, quantity: 1 };
  const subtotalResult = safeLineSubtotal(details.unitPricePaise, line.quantity);
  return subtotalResult.success ? success([...cartResult.value, line]) : subtotalResult;
}

/**
 * Add an unavailable offering with caller-supplied display/date metadata.
 * The value is not parsed, normalized, or used to calculate a calendar date.
 */
export function scheduleUnavailableOffering(
  cart: readonly CartLine[],
  restaurantId: string,
  offeringId: string,
  scheduledFor: string,
  catalog: Catalog,
): CartResult<CartLine[]> {
  if (!isNonBlankString(scheduledFor)) {
    return failure(
      'invalid-schedule-date',
      'Scheduling requires a non-blank caller-supplied display/date string.',
    );
  }
  const identityResult = validateIdentity(restaurantId, offeringId);
  if (!identityResult.success) {
    return identityResult;
  }
  const cartResult = validateCart(cart);
  if (!cartResult.success) {
    return cartResult;
  }
  const detailsResult = resolveOffering(catalog, restaurantId, offeringId);
  if (!detailsResult.success) {
    return detailsResult;
  }
  const details = detailsResult.value;
  if (details.offering.availability !== 'unavailable') {
    return failure('offering-available', 'Only currently unavailable offerings can be scheduled.');
  }

  const index = findLineIndex(cartResult.value, restaurantId, offeringId);
  if (index >= 0) {
    return incrementLine(cartResult.value, index, details, scheduledFor);
  }
  const line: CartLine = { restaurantId, offeringId, quantity: 1, scheduledFor };
  const subtotalResult = safeLineSubtotal(details.unitPricePaise, line.quantity);
  return subtotalResult.success ? success([...cartResult.value, line]) : subtotalResult;
}

/** Increase a line while preserving its optional display/date metadata. */
export function increaseCartLine(
  cart: readonly CartLine[],
  restaurantId: string,
  offeringId: string,
  catalog: Catalog,
): CartResult<CartLine[]> {
  const identityResult = validateIdentity(restaurantId, offeringId);
  if (!identityResult.success) {
    return identityResult;
  }
  const cartResult = validateCart(cart);
  if (!cartResult.success) {
    return cartResult;
  }
  const index = findLineIndex(cartResult.value, restaurantId, offeringId);
  if (index < 0) {
    return failure('line-not-found', 'The requested cart line does not exist.');
  }
  const detailsResult = resolveOffering(catalog, restaurantId, offeringId);
  if (!detailsResult.success) {
    return detailsResult;
  }
  return incrementLine(cartResult.value, index, detailsResult.value, cartResult.value[index].scheduledFor);
}

/** Decrease a line; decreasing quantity one removes it. */
export function decreaseCartLine(
  cart: readonly CartLine[],
  restaurantId: string,
  offeringId: string,
  catalog: Catalog,
): CartResult<CartLine[]> {
  const identityResult = validateIdentity(restaurantId, offeringId);
  if (!identityResult.success) {
    return identityResult;
  }
  const cartResult = validateCart(cart);
  if (!cartResult.success) {
    return cartResult;
  }
  const index = findLineIndex(cartResult.value, restaurantId, offeringId);
  if (index < 0) {
    return failure('line-not-found', 'The requested cart line does not exist.');
  }
  const detailsResult = resolveOffering(catalog, restaurantId, offeringId);
  if (!detailsResult.success) {
    return detailsResult;
  }
  if (cartResult.value[index].quantity === 1) {
    return success(cartResult.value.filter((_, lineIndex) => lineIndex !== index));
  }

  const quantity = cartResult.value[index].quantity - 1;
  const subtotalResult = safeLineSubtotal(detailsResult.value.unitPricePaise, quantity);
  if (!subtotalResult.success) {
    return subtotalResult;
  }
  return success(
    cartResult.value.map((line, lineIndex) =>
      lineIndex === index ? { ...line, quantity } : { ...line },
    ),
  );
}

/** Remove a line by identity without consulting catalog data, enabling safe cleanup. */
export function removeCartLine(
  cart: readonly CartLine[],
  restaurantId: string,
  offeringId: string,
): CartResult<CartLine[]> {
  const identityResult = validateIdentity(restaurantId, offeringId);
  if (!identityResult.success) {
    return identityResult;
  }
  const cartResult = validateCart(cart);
  if (!cartResult.success) {
    return cartResult;
  }
  const index = findLineIndex(cartResult.value, restaurantId, offeringId);
  if (index < 0) {
    return failure('line-not-found', 'The requested cart line does not exist.');
  }
  return success(cartResult.value.filter((_, lineIndex) => lineIndex !== index));
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Derive current delivery eligibility and safe integer-paise subtotals. */
export function selectCartSummary(
  cart: readonly CartLine[],
  catalog: Catalog,
): CartResult<CartSummary> {
  const cartResult = validateCart(cart);
  if (!cartResult.success) {
    return cartResult;
  }

  const lineSummaries: CartLineSummary[] = [];
  for (const line of cartResult.value) {
    const detailsResult = resolveOffering(catalog, line.restaurantId, line.offeringId);
    if (!detailsResult.success) {
      return detailsResult;
    }
    const details = detailsResult.value;
    const subtotalResult = safeLineSubtotal(details.unitPricePaise, line.quantity);
    if (!subtotalResult.success) {
      return subtotalResult;
    }
    lineSummaries.push({
      line: { ...line },
      restaurant: { ...details.restaurant },
      offering: { ...details.offering },
      unitPricePaise: details.unitPricePaise,
      lineSubtotalPaise: subtotalResult.value,
      eligibility: eligibilityFor(details.restaurant.deliveryStatus),
    });
  }

  lineSummaries.sort(
    (left, right) =>
      compareStrings(left.line.restaurantId, right.line.restaurantId) ||
      compareStrings(left.line.offeringId, right.line.offeringId),
  );

  const byRestaurant = new Map<string, CartLineSummary[]>();
  for (const line of lineSummaries) {
    const groupLines = byRestaurant.get(line.line.restaurantId) ?? [];
    groupLines.push(line);
    byRestaurant.set(line.line.restaurantId, groupLines);
  }

  const groups: CartRestaurantGroup[] = [];
  let eligibleSubtotalPaise = 0;
  let blockedSubtotalPaise = 0;
  for (const [restaurantId, lines] of byRestaurant) {
    let subtotalPaise = 0;
    for (const line of lines) {
      const nextSubtotal = safeSum(subtotalPaise, line.lineSubtotalPaise);
      if (!nextSubtotal.success) {
        return nextSubtotal;
      }
      subtotalPaise = nextSubtotal.value;
    }
    const eligibility = lines[0].eligibility;
    const restaurantSubtotal = safeSum(
      eligibility === 'eligible' ? eligibleSubtotalPaise : blockedSubtotalPaise,
      subtotalPaise,
    );
    if (!restaurantSubtotal.success) {
      return restaurantSubtotal;
    }
    if (eligibility === 'eligible') {
      eligibleSubtotalPaise = restaurantSubtotal.value;
    } else {
      blockedSubtotalPaise = restaurantSubtotal.value;
    }
    groups.push({
      restaurantId,
      restaurantName: lines[0].restaurant.name,
      eligibility,
      lines,
      subtotalPaise,
    });
  }

  const eligibleGroups = groups.filter((group) => group.eligibility === 'eligible');
  const blockedGroups = groups.filter((group) => group.eligibility === 'blocked');
  const eligibleLines = lineSummaries.filter((line) => line.eligibility === 'eligible');
  const blockedLines = lineSummaries.filter((line) => line.eligibility === 'blocked');
  return success({
    empty: lineSummaries.length === 0,
    canCheckout: eligibleLines.length > 0,
    groups,
    eligibleGroups,
    blockedGroups,
    eligibleLines,
    blockedLines,
    eligibleSubtotalPaise,
    blockedSubtotalPaise,
  });
}

function eligibilityFor(deliveryStatus: DeliveryStatus): CartEligibility {
  return deliveryStatus === 'delivering' ? 'eligible' : 'blocked';
}
