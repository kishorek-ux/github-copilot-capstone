# MealMap cart UI

## Menu actions

The location-wide menu list is shared across restaurants and therefore does not add an item without a restaurant context. Open a restaurant's menu to add an available item or explicitly schedule an unavailable item ([`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx), [`MenuCartControls.tsx`](../../src/features/cart/MenuCartControls.tsx)).

Once an item is in the cart, its restaurant-specific controls provide decrease, increase, and remove actions. Quantity is limited to six; the increase control remains visible but disabled at the limit. Decreasing a line at quantity one removes it. Menu controls and cart controls use the same pure cart-domain operations ([`MenuCartControls.tsx`](../../src/features/cart/MenuCartControls.tsx), [`cart/index.ts`](../../src/domain/cart/index.ts), [FR-20–FR-22](../../requirements.md#L111)).

For unavailable items, the user selects **Schedule for tomorrow**. Per the human's T10 choice, the cart stores and displays the non-calendar label **“Available tomorrow”**, followed by a notice that it is display-only and does not arrange fulfillment. No calendar date, timezone, or locale is calculated ([`CartLine`](../../src/state/sessionStore.ts), [`cart-rules.md`](./cart-rules.md), [FR-18](../../requirements.md#L109)).

## Cart view and persistence

The discovery screen provides a cart shortcut with the total quantity, an order-history action, and a session-only cart view. The cart groups lines by restaurant, shows line and restaurant subtotals in INR, and calculates eligible and blocked subtotals separately. Current restaurant delivery status determines eligibility; blocked lines remain in the cart and are excluded from the eligible subtotal. Adding from another restaurant does not clear or prompt about existing lines ([`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx), [`CartPanel.tsx`](../../src/features/cart/CartPanel.tsx), [`useSessionCart.ts`](../../src/features/cart/useSessionCart.ts), [`cart/index.ts`](../../src/domain/cart/index.ts), [FR-23](../../requirements.md#L114)).

The cart uses the T4 `sessionStore` adapter. Missing cart data starts empty; malformed or incompatible data produces a visible recovery notice. If session storage is unavailable, the adapter retains state in memory for the open page only ([`useSessionCart.ts`](../../src/features/cart/useSessionCart.ts), [`sessionStore.ts`](../../src/state/sessionStore.ts), [FR-24](../../requirements.md#L115)).

An empty cart offers a link back to restaurant browsing. If no eligible lines remain, the cart explains that checkout is unavailable. Otherwise, **Continue to checkout** opens the T11 review and simulated-payment flow. Checkout fees are calculated from the combined eligible subtotal, and blocked items remain in the cart after a successful simulated order ([`CartPanel.tsx`](../../src/features/cart/CartPanel.tsx), [`CheckoutPanel.tsx`](../../src/features/checkout/CheckoutPanel.tsx), [checkout and pricing notes](./checkout-and-pricing.md)).

## Verification

- `npm.cmd run typecheck` — passed.
- `npm.cmd test -- src/test/cart/cart.test.ts src/test/cart/CartFeature.test.tsx src/test/discovery/DiscoveryScreen.test.tsx src/test/App.test.tsx src/test/onboarding/onboarding.test.tsx` — passed (5 files, 33 tests).
- `npm.cmd run build` — passed.
- `npx.cmd playwright test e2e/cart.spec.ts` — passed (4 tests).

Focused UI tests: [`CartFeature.test.tsx`](../../src/test/cart/CartFeature.test.tsx); domain tests: [`cart.test.ts`](../../src/test/cart/cart.test.ts); browser coverage: [`cart.spec.ts`](../../e2e/cart.spec.ts).

