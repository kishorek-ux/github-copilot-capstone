# MealMap simulated checkout and pricing

## Checkout review

Checkout is available when at least one line belongs to a restaurant in the active sample city that is currently delivering and the offering is available or explicitly scheduled. The review groups eligible items by restaurant, preserves the display-only **“Available tomorrow”** label, and lists subtotal, delivery fee, tax, and final total separately. Cross-city, non-delivering, and otherwise non-orderable lines are excluded and remain in the cart ([`prepareCheckout()`](../../src/domain/checkout/index.ts), [`CheckoutPanel.tsx`](../../src/features/checkout/CheckoutPanel.tsx), [FR-18, FR-23, and FR-25](../../requirements.md)).

Before submitting an outcome, the user must enter fictional house/building and street/locality values. The checkout uses the active city from the canonical profile, not a city passed from a rendered checkout snapshot. The warning says not to enter a real address and that the address is saved only with a successful session order and is never transmitted. No email, phone, password, card, or other payment fields are requested ([`CheckoutPanel.tsx`](../../src/features/checkout/CheckoutPanel.tsx), [`createCheckoutCommandHandler()`](../../src/domain/checkout/index.ts), [`appStateOwner.ts`](../../src/state/appStateOwner.ts), [FR-25–FR-26](../../requirements.md)).

## Charges

Pricing is calculated once from the combined eligible-item subtotal in integer paise:

- Delivery fee = 1% of the eligible item subtotal.
- Tax = 2.5% of the eligible item subtotal.
- Each charge is independently rounded half-up to the nearest paise.
- Final total = item subtotal + delivery fee + tax.
- No tip or other charge is added.

The pricing domain uses integer-rational arithmetic to avoid floating-point rounding in the charge calculation ([`calculateCheckoutPricing()`](../../src/domain/pricing/index.ts), [FR-25](../../requirements.md)).

## Simulated outcomes and persistence

The user explicitly chooses **Success** or **Failure**. Checkout submits only that intent through the synchronous app-state owner. Its handler reads the latest canonical profile/city, cart, address draft, validated catalog, and order history, then revalidates the address and line eligibility. If checkout details changed since the review, checkout displays a review message, resets the selected outcome, and waits for the user to review before submitting again. This is a deterministic demo simulation; no payment is requested or processed and no network request is made ([`CheckoutPanel.tsx`](../../src/features/checkout/CheckoutPanel.tsx), [`createCheckoutCommandHandler()`](../../src/domain/checkout/index.ts), [`appStateOwner.ts`](../../src/state/appStateOwner.ts)).

- **Failure** shows exactly: “Payment failed. Your cart is unchanged. You can try again.” It does not write an order or change the cart.
- **Success** publishes one complete in-memory transition containing one combined session-only order for eligible lines, the remaining blocked cart lines, and a cleared checkout-address draft. The fictional address appears only on that successful order. The owner persists changed order/cart domains through the existing session adapter; its memory-only fallback remains available when session storage cannot be used.

Order history and cart are separate `sessionStorage` domains. The in-memory owner transition is synchronous, but the adapter may perform separate writes; this is not database-style cross-key atomicity. The address draft is never persisted separately ([`appStateOwner.ts`](../../src/state/appStateOwner.ts), [`sessionStore.ts`](../../src/state/sessionStore.ts), [FR-27–FR-29 and NFR-4](../../requirements.md)).

## Verification

- `npm.cmd run typecheck` — passed in the current T11 implementation session.
- `npm.cmd test -- src/test/checkout/checkout.test.ts src/test/checkout/CheckoutFeature.test.tsx src/test/pricing/pricing.test.ts src/test/state/appStateOwner.test.ts src/test/cart/CartFeature.test.tsx src/test/cart/cart.test.ts` — passed (6 files, 48 tests) in the current T11 implementation session.
- `npm.cmd run test:e2e -- e2e/checkout.spec.ts` — passed (1 Playwright test) in the current T11 implementation session.
- The full unit suite, full E2E suite, and T15 accessibility audit were not run in this T11 session.
