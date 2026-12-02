# MealMap order history and reorder

## Session-only order history

The discovery header opens a history view that reads combined simulated orders from the session-state adapter. Each order displays its ID, creation time, recorded item lines and schedule labels, plus the saved subtotal, delivery fee, tax, and final total. Fictional address fields are not displayed in the history view ([`OrdersPanel.tsx`](../../src/features/orders/OrdersPanel.tsx), [`sessionStore.ts`](../../src/state/sessionStore.ts), [FR-28–FR-29](../../requirements.md#L124)).

The view states that order history is limited to the browser session. The adapter uses `sessionStorage` with a memory-only fallback and reports a visible recovery notice when storage is unavailable or saved order data cannot be read ([`sessionStore.ts`](../../src/state/sessionStore.ts), [`OrdersPanel.tsx`](../../src/features/orders/OrdersPanel.tsx), [NFR-4–NFR-5](../../requirements.md#L152)).

## Reorder behavior

The reorder button sends only the saved order ID to the shared `AppStateOwner` command. Its handler looks up the order and re-reads the current active city, cart, and validated catalog from canonical state at commit time; it does not decide from the rendered cart/catalog. It rechecks each saved restaurant/offering line independently. Lines outside the current city, from restaurants not currently delivering, or with offerings currently unavailable are skipped with visible, distinct reasons. Missing restaurants or offerings in the current sample catalog are also reported. Unavailable offerings are never scheduled during reorder ([`createReorderCommandHandler()` and `prepareReorder()`](../../src/domain/orders/index.ts), [handler registration](../../src/App.tsx)).

For each currently available item at a same-city, delivering restaurant, reorder adds only the saved units that fit in that exact cart line up to six. A full line is skipped with an explanation; partial capacity is added and the omitted unit count is reported. The same offering at another restaurant is a separate cart line and has a separate cap. Results show additions, skips, and quantity reductions, confirm they were rechecked against current state, and say that no order was placed. The user must review the cart and submit checkout separately. Standard FR-18 scheduling from discovery/cart remains available; reorder presents no schedule choice ([`OrdersPanel.tsx`](../../src/features/orders/OrdersPanel.tsx), [`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx), [FR-18 and FR-34](../../requirements.md#L109)).

## Verification

Focused reorder rules and UI tests are in [`reorder.test.ts`](../../src/test/orders/reorder.test.ts) and [`OrdersFeature.test.tsx`](../../src/test/orders/OrdersFeature.test.tsx); the browser journey is in [`orders.spec.ts`](../../e2e/orders.spec.ts). These tests cover current-state revalidation, per-restaurant/offering limits, skip reasons, no reorder scheduling, no automatic order submission, and unchanged standard-cart scheduling. The commands and outcomes below were observed for this implementation; broader T15 verification is separate.

- `npm.cmd run typecheck` — passed (`tsc --noEmit`, exit code 0).
- `npm.cmd test -- src/test/orders/reorder.test.ts src/test/orders/OrdersFeature.test.tsx src/test/cart/cart.test.ts src/test/cart/CartFeature.test.tsx src/test/state/appStateOwner.test.ts` — passed (5 files, 38 tests).
- `npm.cmd run test:e2e -- e2e/orders.spec.ts` — passed (1 Playwright test).

The full T15 suite was not run as part of T12.
