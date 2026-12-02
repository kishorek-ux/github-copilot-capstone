# MealMap Testing and Verification

## Development launch amendment

- Run: `npm.cmd run typecheck` passed on 2026-11-26.
- Run: `npm.cmd run dev` with `BROWSER=none` started Vite and returned HTTP 200 for the local app entry point on 2026-11-26.
- Recommended, not run: observe that the default browser opens automatically without `BROWSER=none`, as required by [NFR-11](../../requirements.md). The server-only check does not verify browser launch.

## T74560-2 current verification

These checks were run for the dedicated detail view on 2026-11-29; they are separate from the historical runs below.

| Command | Observed result |
|---|---|
| `npm.cmd run typecheck` | Exit 0; no diagnostics. |
| `npm.cmd test` | Exit 0; 18 files, 166 tests passed. |
| `npm.cmd test -- src/test/discovery/DiscoveryScreen.test.tsx src/test/cart/CartFeature.test.tsx src/test/checkout/CheckoutFeature.test.tsx src/test/orders/OrdersFeature.test.tsx` | Exit 0; 4 files, 28 tests passed. |
| `$env:CI = '1'; npm.cmd run test:e2e -- discovery.spec.ts cart.spec.ts checkout.spec.ts orders.spec.ts profile.spec.ts t15-cross-feature.spec.ts` | Exit 0; 18 tests passed, including the key-screen axe test. |
| `$env:CI = '1'; npm.cmd run test:e2e -- discovery.spec.ts --grep=keyboard` | Exit 0; 4 tests passed, including keyboard-only entry, return, and second selection at 375px and 1280px. |

Formal Stage 7 verification subsequently reran `npm.cmd test` (166 passed), `npm.cmd run build` (exit 0; typecheck and Vite build), and the six-file browser command above (20 passed, including the two added keyboard journeys). A local relative-link check found no broken targets among 160 links; fragment anchors were not checked.

Component coverage includes filtered detail, shared sorting, retained cart/favorite/reaction state, stale selection and city-change focus fallback ([`DiscoveryScreen.test.tsx`](../../src/test/discovery/DiscoveryScreen.test.tsx)). Browser coverage includes keyboard-only entry, return, and second selection at 375px and 1280px. The separate sort/cart keyboard test programmatically focuses some controls. Detail overflow is also checked at both widths ([`discovery.spec.ts`](../../e2e/discovery.spec.ts), [`t15-cross-feature.spec.ts`](../../e2e/t15-cross-feature.spec.ts)).

The full browser suite, manual assistive-technology review, and formal accessibility conformance assessment were not run for this verification. Axe and these keyboard checks do not establish formal conformance.

## T15 run evidence

The historical final T15 verification run is detailed in the [MealMap verification report](../verification/mealmap.md); it predates the dedicated detail view.

| Command | Observed result |
|---|---|
| `npm.cmd run typecheck` | Exit 0; no diagnostics. |
| `npm.cmd test` | Exit 0; 18 test files and 146 tests passed. |
| `npm.cmd run build` | Exit 0; TypeScript check passed and Vite transformed 62 modules. |
| `npm.cmd run test:e2e` | Exit 0; 23 Playwright tests passed. |
| `npm.cmd run test:e2e:axe` | Exit 0; one isolated static-fixture axe test passed. It does not audit MealMap screens. |
| `npm.cmd run test:e2e -- e2e/t15-cross-feature.spec.ts e2e/discovery.spec.ts` | Exit 0; 8 browser tests passed, including app-screen axe, keyboard order journey, malformed-storage recovery, and discovery focus order. |
| `npm.cmd test -- src/test/profile/ProfileFeature.test.tsx src/test/orders/reorder.test.ts src/test/orders/OrdersFeature.test.tsx src/test/state/appStateOwner.test.ts src/test/state/sessionStore.test.ts src/test/checkout/CheckoutFeature.test.tsx` | Exit 0; 6 focused test files and 79 tests passed. |
| `npm.cmd test -- src/test/cart/CartFeature.test.tsx src/test/checkout/CheckoutFeature.test.tsx src/test/orders/OrdersFeature.test.tsx` | Exit 0; 3 focused test files and 11 tests passed after accessible menu-action labels were aligned with visible text. |

The historical cross-feature keyboard journey recorded browser requests through order history at 375px and 1280px; it observed no non-app-origin requests and no horizontal overflow. It also covered session reset, malformed stored domains, reduced motion, and checkout success. The historical full browser suite covered profile city changes, reorder and standard cart scheduling, checkout failure/success and address privacy, and menu image fallback ([`t15-cross-feature.spec.ts`](../../e2e/t15-cross-feature.spec.ts), [`profile.spec.ts`](../../e2e/profile.spec.ts), [`orders.spec.ts`](../../e2e/orders.spec.ts), [`checkout.spec.ts`](../../e2e/checkout.spec.ts), [`shell.spec.ts`](../../e2e/shell.spec.ts)).

Focused D21 tests cover latest-cart re-confirmation, cancellation, empty-cart changes, active-city enforcement, and address-draft clearing ([`ProfileFeature.test.tsx`](../../src/test/profile/ProfileFeature.test.tsx)). D22 tests cover per-restaurant/offering limits, partial additions, skip reasons, summaries, no reorder scheduling, and no automatic order submission ([`reorder.test.ts`](../../src/test/orders/reorder.test.ts), [`OrdersFeature.test.tsx`](../../src/test/orders/OrdersFeature.test.tsx)). Checkout and owner tests cover latest-state commands and success/failure invariants ([`CheckoutFeature.test.tsx`](../../src/test/checkout/CheckoutFeature.test.tsx), [`appStateOwner.test.ts`](../../src/test/state/appStateOwner.test.ts)).

The app-screen axe audit scanned welcome, name entry, location selection, discovery, menu, profile editor, cart, checkout, and order history, and reported no violations in the final run. Earlier during T15, it identified visible-label/name mismatches and repeated feedback landmarks; the accessible button names and feedback group semantics were corrected, then the focused and full E2E suites passed. Automated axe checks and keyboard journeys are not a formal WCAG conformance assessment.

## Recommended, not run

- Manual screen-reader and broader assistive-technology review.
- Accessibility evaluation beyond the automated axe checks and tested keyboard journeys; no formal WCAG conformance assessment was performed.
- Additional browser engines and viewport sizes beyond Chromium and the tested 375px/1280px journeys.
- Broader network observation of interactions outside the tested order journeys.
- Numeric performance checks: an approved numeric target is `Not Found` in [NFR-9](../../requirements.md).

Session state uses independent `sessionStorage` keys. These checks do not establish database-style atomicity or rollback across keys; do not describe separate storage writes as ACID transactions.
