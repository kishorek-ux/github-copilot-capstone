# MealMap T15 Verification Report

**Final verification run:** 2026-11-20  
**Scope:** T15 cross-feature verification after T12 D22 reorder and T13 D21 profile/city implementation. T14 was already complete.  
**Acceptance source:** T15 in [impl-plan.md](../../impl-plan.md), approved behavior in [requirements.md](../../requirements.md), and contracts in [architecture.md](../../architecture.md).

## Run

| Exact command | Exit | Observed result |
|---|---:|---|
| `npm.cmd run typecheck` | 0 | `tsc --noEmit` completed with no diagnostics. |
| `npm.cmd test` | 0 | Vitest: 18 test files passed; 146 tests passed. |
| `npm.cmd run build` | 0 | TypeScript check completed; Vite transformed 62 modules and built the production output. |
| `npm.cmd run test:e2e` | 0 | Playwright: all 23 tests passed. |
| `npm.cmd run test:e2e:axe` | 0 | The isolated static-fixture axe test passed; it is a tooling smoke test, not an app audit. |
| `npm.cmd run test:e2e -- e2e/t15-cross-feature.spec.ts e2e/discovery.spec.ts` | 0 | All 8 tests passed, including the app-screen axe audit, keyboard order journey, malformed-storage recovery, responsive checks, and discovery keyboard-search focus order. |
| `npm.cmd test -- src/test/profile/ProfileFeature.test.tsx src/test/orders/reorder.test.ts src/test/orders/OrdersFeature.test.tsx src/test/state/appStateOwner.test.ts src/test/state/sessionStore.test.ts src/test/checkout/CheckoutFeature.test.tsx` | 0 | 6 focused test files passed; 79 tests passed. |
| `npm.cmd test -- src/test/cart/CartFeature.test.tsx src/test/checkout/CheckoutFeature.test.tsx src/test/orders/OrdersFeature.test.tsx` | 0 | 3 focused test files passed; 11 tests passed after accessible menu-action labels were aligned with visible text. |

During T15, the first app-screen audit identified menu-action accessible-name mismatches and repeated feedback landmarks. The button names were updated to include their visible labels, and repeated feedback sections were changed from landmarks to named groups. The discovery keyboard-search test was aligned with the profile editor now present in the focus order. The focused checks and final full E2E suite passed after these corrections.

## T15 acceptance evidence

| Requirement area | Evidence observed |
|---|---|
| No requests to non-app origins | The focused keyboard journey records browser requests through order history at both configured widths and asserts no non-app-origin requests. Passed in `e2e/t15-cross-feature.spec.ts`; this does not cover every possible app interaction. |
| Keyboard-only order journey | Keyboard events complete demo entry, sample-city selection, add-to-cart, simulated checkout success, and order-history viewing. Passed at both 375px and 1280px in `e2e/t15-cross-feature.spec.ts`. The discovery keyboard-search focus-order check also passed. |
| 375px and 1280px | The keyboard journey checks overflow during onboarding, discovery, cart, checkout success, and order history at both widths. The shell viewport test also passed. |
| Reduced motion | `e2e/shell.spec.ts` passed its reduced-motion check and observed non-essential navigation transitions set to `0s`. |
| Fresh session and corrupt storage | The full suite passed fresh-session checks. The T15 browser test seeded malformed profile/cart/orders/likes/feedback session keys and recovered to a usable fresh demo state. |
| D21 city transitions | The full suite passed the profile confirm/cancel browser journey. Focused profile tests cover empty-cart immediate changes, cancellation as a no-op, stale-cart re-confirmation against the latest cart, clearing cart/address draft on confirmation, and active-city enforcement. |
| D22 reorder | Focused tests cover per-restaurant/offering limits at six, partial additions and omitted quantities, full-line and eligibility skips with reasons, no unavailable-item scheduling, visible results, and no automatic order submission. The full suite passed `e2e/orders.spec.ts`; ordinary cart scheduling remains available. |
| F9 latest-state commands | Focused state-owner, profile, checkout, and reorder tests cover the city-confirm, checkout, and reorder command paths using canonical current state, including stale-cart confirmation and visible review behavior. |
| Checkout success/failure and address privacy | `e2e/checkout.spec.ts` passed. It verifies failure preserves the cart and creates no order; success creates the demo order, removes eligible lines, retains blocked lines, and stores the fictional address only with the session order. |
| Axe | The app-screen audit passed with no violations on welcome, name entry, location selection, discovery, menu, profile editor, cart, checkout, and order history. The isolated axe smoke test also passed. Neither automated run establishes WCAG conformance. |

The approved requirement-to-task mapping remains in the [implementation plan](../../impl-plan.md). Feature-specific documentation links the relevant unit, component, and browser tests. This report does not claim that every FR/NFR acceptance criterion was independently exercised by the T15 journeys.

## Recommended, not run

- Manual screen-reader and broader assistive-technology testing.
- Formal WCAG 2.1 AA assessment or conformance claim.
- Browser engines other than the configured Chromium Playwright project.
- Viewports outside the tested 375px and 1280px widths.
- Broader network monitoring of interactions outside the tested order journeys.
- Numeric performance checks or benchmarks; the approved target is `Not Found` in NFR-9.
- Failure-injection coverage for a later `sessionStorage` domain write failing after an earlier write. Separate domain writes are not cross-key ACID transactions or rollback-safe as a group.

## Documentation traceability

- [Testing notes](../mealmap/testing.md) distinguish observed results from recommended checks and summarize T15 evidence and gaps.
- [Profile notes](../mealmap/profile.md), [order history and reorder notes](../mealmap/order-history-and-reorder.md), and [session-state notes](../mealmap/session-state.md) document D21, D22, F9, and session-only limitations.
- [Architecture](../../architecture.md) now records implemented command behavior and the remaining cross-key persistence and accessibility-assurance limitations.
- [readme.md](../../readme.md) summarizes current MealMap capabilities and verification without claiming WCAG conformance or out-of-scope services.
