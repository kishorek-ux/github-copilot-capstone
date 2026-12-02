# Implementation plan: MealMap

- **Based on:** approved [requirements.md](requirements.md) (including D21/D22) and [architecture.md](architecture.md) (base, D21, and D22 approved); current [design-review.md](design-review.md) (D21/F2, F7, and F12 resolved; F6 open; F8 plan approval resolved)
- **Status:** Approved
- **Approved by / date:** Kishore-K_epam; date: `Not Found`
- **Development launch amendment:** Approved by Kishore-K_epam, 2026-11-26; T17 is authorized.
- **T17 verification:** Script and local-server response checked; automatic default-browser launch remains unverified. See [testing notes](docs/mealmap/testing.md).
- **Restaurant favorites amendment:** Approved by Kishore-K_epam, 2026-11-26; T18 implementation and focused local tests are authorized. Browser E2E requires separate authorization.
- **T18 implementation:** Implemented; code review and verification accepted by Kishore-K_epam on 2026-11-26. Typecheck, unit suite, and focused browser checks passed. See [discovery verification](docs/mealmap/discovery.md#favorites-verification-2026-11-26).

The user approved this amended plan and authorized the T4/T11 prerequisite follow-ups plus the previously selected T12, T13, T15, and T16 tasks; T14 is already complete. This does not authorize unrelated tasks or imply verification results. The prior plan approval predates D22/FR-34 and does not substitute for this amendment's approval. D22 architecture approval date: `Not Found`. The repository contains partial application modules, but the approved F9/D21/D22 behavior is not established by that fact; see [architecture.md](architecture.md) §10 for documented implementation gaps. Only the 19 original assets/mappings recorded in [docs/mealmap/asset-manifest.md](docs/mealmap/asset-manifest.md) are approved and must remain unchanged; other files under `src/resources/` remain unapproved.

## 1. Task list (in dependency order)

| ID | Task | Requirement IDs | Depends on | Files expected to change | Verification step | Docs to update |
|---|---|---|---|---|---|---|
| T1 | Verify and maintain the separate onboarding and discovery image checklists, listing each image category, usage location, and recommended aspect ratio/format (hero, restaurant cards, menu items, logo/favicon). Reference the already-approved original assets/mappings; identify other `src/resources/` files as unapproved. Do not reopen asset approval or request a size/loading budget. | FR-15; NFR-9 | none | `docs/mealmap/asset-checklist.md` | Checklist covers every required category and usage with non-binding recommendations, links to the approved manifest, and states that unlisted files are not approved and no numeric size/loading limit is required. | `docs/mealmap/asset-checklist.md` |
| T2 | Add the already human-approved `@axe-core/playwright` as a development dependency; update the lockfile and test setup as required. Do not install or change any other unapproved package. | NFR-1, NFR-8 | none | `package.json`, `package-lock.json`, `playwright.config.ts`, `e2e/` | After implementation, `npm ls @axe-core/playwright` resolves the approved version, the lockfile is consistent, and a minimal axe smoke test runs; no unrelated dependency changes appear. | `docs/mealmap/testing.md`, `readme.md` |
| T3 | Create the React app foundation and shared shell/navigation, responsive layout, accessible status/empty/loading/error patterns, interaction states, and reduced-motion behavior. Keep image-dependent welcome/discovery UI out until T6/T7/T8 gates are met. | FR-14, FR-35–FR-37; NFR-1, NFR-2, NFR-6, NFR-9 | none | `src/App.tsx`, `src/app/`, `src/components/`, `src/styles/`, `src/main.tsx`, `src/test/` | `npm run typecheck` and focused RTL tests pass; keyboard focus and control states are observable; reduced-motion test confirms non-essential transitions are suppressed; shell renders without horizontal overflow at 375px and 1280px. | `readme.md`, `docs/mealmap/ui-and-navigation.md` |
| T4 | Implement the typed, versioned `sessionStorage` adapter for approved demo-state domains and a synchronous in-memory command owner for canonical profile/city, cart, checkout-address draft, and validated catalog state. Define intent-based city-confirm, checkout, and reorder command interfaces so commits read latest canonical state, not render snapshots, and publish complete in-memory transitions. Include per-domain validation, safe defaults, caught storage failures, and memory-only behavior when storage is unavailable. Never fall back to `localStorage`, cookies, or a backend; do not describe separate `sessionStorage` writes as database/ACID-atomic. | FR-2, FR-4, FR-18, FR-24, FR-28–FR-32, FR-34; NFR-3–NFR-5 | none | `src/state/sessionStore.ts`, `src/state/`, `src/test/state/` | Unit tests cover missing, malformed, incompatible, and unavailable storage for each domain; verify command callers submit intent rather than snapshots and the owner exposes one current canonical state; reads recover without throwing, persistence uses only sessionStorage, and documentation makes no cross-key atomicity claim. | `docs/mealmap/session-state.md` |
| T5 | Define catalog types, local JSON data, and validation for the exact 10 locations, 100 assigned unique restaurant names, shared 15-item menu, required fictional fields, cuisine/delivery mix, popularity tiers, and INR prices. Defer verification of bindings to the already-approved image manifest to T6; do not add placeholders or guess image mappings. | FR-6–FR-10; NFR-5, NFR-10 | none | `src/data/`, `src/domain/catalog/`, `src/test/catalog/` | Automated data checks assert 10 locations, 10 uniquely named restaurants per location, the exact 15 menu names per restaurant, all four cuisines, both delivery states, both diet classes and availability states, valid tier labels, and INR price data; malformed records return a recoverable catalog error. | `docs/mealmap/catalog.md` |
| T6 | Verify the existing approved local asset manifest and its bindings to catalog/application records, preserving the 19 original files unchanged and the documented no-numeric-budget decision. Do not introduce unlisted assets or reopen asset delivery/approval. | FR-15; NFR-9 | T1, T5 | `docs/mealmap/asset-manifest.md`, `src/data/`, `src/domain/catalog/`, `src/test/catalog/` | Automated/manual binding checks show each required role points only to an approved local file; no external, placeholder, generated, or unlisted asset is introduced; originals and the no-budget decision remain unchanged. | `docs/mealmap/asset-manifest.md`, `docs/mealmap/asset-checklist.md`, `docs/mealmap/catalog.md` |
| T7 | Implement demo welcome/entry and location selection using the approved hero/logo assets. Require only a fictional display name, trim and reject blank input with a helpful message, visibly warn against real personal information, explain session-only reset, and require one of the ten locations before browsing. No sign-in/account flow. | FR-1–FR-5; NFR-1, NFR-3, NFR-4, NFR-7 | T3, T4, T5, T6 | `src/features/onboarding/`, `src/features/locations/`, `src/test/onboarding/`, `e2e/onboarding.spec.ts` | RTL/E2E verifies all 10 locations exactly, blank/whitespace rejection, trimmed valid entry, no sign-in or credential fields, fictional-only and session-only notices, and browsing blocked before location choice; keyboard path reaches and activates all controls. | `readme.md`, `docs/mealmap/onboarding-and-locations.md` |
| T8 | Implement image-dependent restaurant/menu discovery using the approved local assets after T6 verifies bindings. Render images with meaningful or decorative alt treatment and graceful failed-image fallback; expose restaurant/menu fields, location-wide type-labelled search, dietary filters, tier/price sorting, and recoverable data states. | FR-7–FR-16; NFR-1, NFR-3, NFR-6, NFR-7, NFR-9, NFR-10 | T5, T6, T7 | `src/features/discovery/`, `src/components/`, `src/test/discovery/`, `e2e/discovery.spec.ts` | Tests verify 10 restaurants per location, menu fields and approved image bindings, both result types scoped to the active location, filter reset, deterministic popularity and ascending/descending price sorts, empty/error states, broken-image fallback/alt behavior, keyboard operation, and mobile/desktop layouts. | `docs/mealmap/asset-checklist.md`, `docs/mealmap/discovery.md` |
| T9 | Implement pure cart operations and selectors: add available items, explicitly schedule unavailable items for tomorrow, quantities 1–6, remove/decrease, multi-restaurant grouping, eligibility based on current delivery status, and safe totals. Preserve blocked lines and exclude them from eligible totals. | FR-17–FR-24; NFR-4, NFR-5, NFR-7, NFR-10 | T4, T5 | `src/domain/cart/`, `src/test/cart/` | Unit tests cover available/scheduled adds and display-label metadata (“Available tomorrow”), max-six constraints, line/cart totals, multiple restaurants without switching prompts, blocked-only and mixed eligibility, blocked-line retention, and corrupt/missing cart recovery. | `docs/mealmap/cart-rules.md` |
| T10 | Connect menu/cart UI to cart operations: show correct add/increase/decrease/remove controls, disabled add/increase at six, tomorrow scheduling with the selected non-calendar “Available tomorrow” label, grouped cart, blocked-item warning, eligible subtotal, empty state, and an explanation when no eligible items can check out. | FR-17–FR-24; NFR-1, NFR-4, NFR-5, NFR-6, NFR-7, NFR-10 | T8, T9 | `src/features/cart/`, `src/features/discovery/`, `src/test/cart/`, `e2e/cart.spec.ts` | RTL/E2E verifies menu/cart interactions, disabled controls at six by mouse and keyboard, quantity and totals updates, grouped cross-restaurant cart, blocked items retained/excluded, blocked-only checkout guard, empty-cart navigation, and 375px/1280px layouts. | `docs/mealmap/cart.md` |
| T11 | Implement checkout review and deterministic simulated payment: require fictional house/building and street/locality only, bind city to canonical active city, show fictional-only warning and eligible lines/scheduled labels, including “Available tomorrow,” and calculate exactly one 1% fee and one 2.5% tax on the combined eligible subtotal, each independently half-up rounded to paise. Implement checkout as an intent-based command through T4's canonical owner: at commit, re-read latest city, cart, address draft, and catalog (not render props), revalidate eligibility, and reject/recompute stale or newly ineligible state with a visible review message before payment continues. Provide explicit simulated Success/Failure choices, collect no payment data, create one combined order on success, retain blocked lines, and preserve the exact failure message: “Payment failed. Your cart is unchanged. You can try again.” | FR-23, FR-25–FR-28; NFR-3–NFR-5, NFR-7, NFR-10 | T4, T7, T9, T10 | `src/domain/checkout/`, `src/domain/pricing/`, `src/features/checkout/`, `src/state/`, `src/test/checkout/`, `src/test/pricing/`, `e2e/checkout.spec.ts` | Unit/RTL/E2E tests verify paise boundaries and combined-subtotal math; stale/render-snapshot checkout cannot commit; current canonical state is revalidated; stale/ineligible checkout produces a visible review message; cancellation/no-submit paths are no-ops; exact failure text leaves cart unchanged/no order; success creates one combined order, removes only eligible ordered lines, retains blocked lines, and stores the fictional address only with the session order. | `docs/mealmap/checkout-and-pricing.md`, `docs/mealmap/session-state.md`, `readme.md` |
| T12 | Implement session-only order history and D22 reorder. Show the session notice and combined orders; when reorder is requested, route an intent through T4's command owner and re-read canonical active city, cart, and current catalog rather than using render snapshots. Per saved restaurant/offering line, add only the saved quantity that fits up to six; a full line is skipped/explained and partial fit reports the omitted quantity. The same item at another current-city restaurant is a separate line with its own cap. Skip and explain out-of-city, non-delivering, and unavailable saved lines; never schedule unavailable items during reorder. Show an additions/skips/reductions summary before checkout and do not submit checkout automatically. FR-18 scheduling from discovery/cart is unchanged. | FR-28, FR-29, FR-34; NFR-4, NFR-5, NFR-7, NFR-10 | T4, T5, T9, T11 | `src/features/orders/`, `src/domain/orders/`, `src/state/`, `src/test/orders/`, `e2e/orders.spec.ts` | Tests verify session-only history, one combined order, latest-state revalidation, and per restaurant/offering line: quantity additions never exceed six; a full line is skipped with reason; partial fit adds only remaining capacity and reports omitted units; same-named offerings at separate restaurants remain separate; current-city, delivery, and availability skips have accurate explanations; reorder never schedules unavailable lines; visible additions/skips/reductions summary precedes checkout; no order is submitted automatically; FR-18 scheduling from discovery/cart remains unchanged. Stale or newly ineligible reorder is rejected/recomputed with a visible review message. | `docs/mealmap/order-history-and-reorder.md`, `docs/mealmap/session-state.md`, `docs/mealmap/cart-rules.md` |
| T13 | Implement the editable demo profile, including display name, selected city, and optional dietary preference, using approved D21 city-change semantics. A nonempty-cart change confirms against the latest canonical cart; if the cart changes after the confirmation prompt, revalidate and request confirmation for the current cart rather than applying a stale confirmation. Confirmation clears the entire cart and in-memory checkout-address draft and updates profile/active city in one published state transition. Cancellation is a no-op, preserving profile city, active browsing, cart, and address draft. An empty-cart change applies immediately and clears the draft. The active city drives discovery, cart eligibility, checkout, and reorder; never retain cross-city cart lines. | FR-30; NFR-3–NFR-5, NFR-7 | T4, T7, T9 | `src/features/profile/`, `src/features/onboarding/`, `src/features/discovery/`, `src/state/`, `src/test/profile/`, `e2e/profile.spec.ts` | Tests verify only the three permitted profile fields; session-only edits; nonempty-cart confirmation against latest cart; a stale prompt re-prompts for current state; confirm clears all cart lines and address draft and switches discovery/active city together; cancel changes none of profile city, active city, cart, or draft; empty-cart switch immediately clears draft; stale/ineligible cross-city cart lines are removed/rejected and cannot reach checkout or reorder. No real identity fields exist. | `docs/mealmap/profile.md`, `docs/mealmap/session-state.md`, `docs/mealmap/cart-rules.md`, `docs/mealmap/ui-and-navigation.md` |
| T14 | Implement per-item like/dislike/clear, 1–5-star feedback with optional comment, and restaurant/item sharing via feature-detected Web Share with copy fallback. Render user-provided strings as text and avoid inventing input length or normalization limits pending F6. | FR-31–FR-33; NFR-3–NFR-5, NFR-7 | T4, T8 | `src/features/engagement/`, `src/domain/sharing/`, `src/test/engagement/`, `e2e/engagement.spec.ts` | Tests verify like/dislike/clear state through in-session navigation, rating bounds 1–5 and optional comment, no network transmission, Web Share invocation when available, and copy fallback/visible error handling when unavailable or denied. | `docs/mealmap/engagement.md` |
| T15 | Complete cross-feature accessibility, privacy, compatibility, and integration verification, explicitly including approved D21 and D22 behavior and the F9 command contract: run axe on key screens, keyboard-only full journey, reduced-motion check, mobile/desktop journeys, session reset/storage corruption checks, and full-journey Playwright observation that fails on any request to a non-app origin. Report scope and observed results without claiming formal WCAG certification, database-style atomic sessionStorage writes, or numeric performance targets. | FR-1–FR-37; NFR-1–NFR-10 | T2, T3, T4, T7–T14 | `e2e/`, `src/test/`, `docs/verification/` | Run `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e`; capture outcomes actually observed. E2E asserts no non-app-origin requests, completes the keyboard order journey, covers 375px and 1280px, reduced motion, fresh session, and corrupt storage. D21 verifies confirm/cancel/empty-cart city transitions against latest state, stale prompts re-confirm the current cart, cart/address clearing as specified, and active-city enforcement. D22/F9 verifies current-state city-confirm, checkout, and reorder commands, city-confirm cancellation as a no-op, stale/newly ineligible visible review, reorder-to-six summaries/no scheduling/no auto-submit, and checkout success/failure/cart/order invariants. Axe reports and remaining gaps are recorded; no test is called passed unless run in this task. | `docs/mealmap/testing.md`, `docs/verification/mealmap.md`, `readme.md` |
| T16 | Finalize product/developer documentation and traceability after all implemented tasks, explicitly documenting D21 city-change semantics, D22 reorder rules, F9 latest-state command decisions, updated design decisions, session-only limitations, fictional address/name cautions, simulated payment, scheduled-label-only behavior, approved asset mapping, and verified-versus-recommended checks. | FR-1–FR-37; NFR-1–NFR-10 | T1–T15 | `readme.md`, `docs/mealmap/`, `docs/verification/` | Documentation review confirms all requirement IDs map to implemented tasks/tests or explicitly recorded limitations/open decisions; D21/D22 and F9 documentation matches approved requirements/architecture; no cross-key ACID claim or unobserved test pass is stated and no out-of-scope service or persistence behavior is promised. | `readme.md`, `docs/mealmap/`, `docs/verification/mealmap.md` |
| T17 | Change only the `dev` script to `vite --open` and document the development launch behavior. | NFR-11 | none | `package.json`, `readme.md` | Verify the script and, when authorized on a desktop with a configured default browser, observe that `npm run dev` opens the app while the server remains running. Report separately if desktop verification cannot be observed. | `readme.md` |
| T18 | Implement the FR-38 restaurant-list favorite toggle and a separate validated session favorites domain using the existing adapter. Support visible and accessible favorite/non-favorite states, session-only persistence, and page-only fallback with a visible warning when storage fails. Do not add a favorites list, filter, backend, or dependency; preserve item reactions. | FR-38; NFR-1, NFR-3–NFR-5, NFR-7 | T4, T8 | `src/state/`, `src/features/discovery/`, `src/styles/`, `src/test/state/`, `src/test/discovery/`, `e2e/discovery.spec.ts` as needed | Run typecheck and focused tests for toggle/re-toggle, accessible state, distinct restaurants, in-session persistence and fresh-session reset, invalid data and storage-failure warning, and unchanged item reactions; run the focused browser test when authorized. Report checks actually run separately from those not run. | `docs/mealmap/discovery.md`, `docs/mealmap/session-state.md` |

## 2. Dependency graph

```text
T1 + T5 ──> T6 ──> T7 ──> T8 ──> T10 ──> T11 ──> T12 ──> T15 ──> T16
T3 + T4 + T5 ───────> T7                         ^       ^
T4 + T5 ──> T9 ──────────────────────────────────┘       |
T4 + T7 + T9 ──> T13                                     |
T4 + T8 ──> T14                                          |
T2 + T3 + T4 + T7–T14 ─────────────────────────────────> T15
T1–T15 ─────────────────────────────────────────────────> T16
```

T4 is the shared canonical-state/command-owner prerequisite for T11 checkout, T12 reorder, and T13 city confirmation; T11 also depends on T4 and contains its directly coupled checkout revalidation. T12 and T13 do not depend on each other. Arrows show implementation prerequisites only. The user authorized the T4/T11 follow-ups and T12/T13/T15/T16; T14 is already complete, and this amendment does not newly authorize other tasks. The linear ranges in T15/T16 dependency lists mean each preceding task in the stated range, not additional dependencies between otherwise independent tasks.

T18 depends on the existing T4 session adapter and T8 discovery UI; their current behavior must be checked before modifying them.

## 3. Blocked tasks

| Task | Blocked by | Unblock condition |
|---|---|---|
| Any proposed input-bound change | F6 in `design-review.md` (decision needed only if bounds/normalization are introduced) | Do not invent length limits or normalization. Safe text rendering and resilient storage may proceed; obtain human approval before adding bounds. This does not block the rest of the plan. |

## 4. Risks

| ID | Risk | Affected tasks | Mitigation |
|---|---|---|---|
| R1 | Unlisted files under `src/resources/` could be mistaken for approved assets. | T1, T6–T8, T15 | Use only the 19 human-approved original assets/mappings in the manifest; preserve originals; the no-numeric-size/loading-limit decision is resolved. |
| R2 | City, cart, address draft, or catalog snapshots could change between render and commit; separate `sessionStorage` writes are not a cross-key transaction. | T4, T11–T13, T15–T16 | Use the shared synchronous command owner to read latest canonical state and publish complete in-memory transitions; stale/newly ineligible checkout or reorder gets rejected/recomputed with a visible review message; cancellation is a no-op. Do not claim database-style atomic sessionStorage writes. |
| R3 | F6 does not specify input length/normalization bounds. | T7, T11, T13, T14 | Implement only approved trim/nonblank rules; render entered values as text; do not invent maximum lengths or normalization policy. F6 is nonblocking unless a bound is proposed. |
| R4 | Existing application modules are partial and may not satisfy approved requirements or architecture contracts; assuming they already do could cause rework or overclaiming. | T3–T16 | Inspect the actual modules during implementation, implement against approved contracts, and verify behavior rather than inferring it from the presence of files. |
| R5 | Rounding per restaurant/line, floating-point arithmetic, or clearing blocked items could violate the combined checkout rules. | T9–T11 | Use integer paise and one combined eligible-subtotal calculation; test half-up boundaries and mixed-cart success/failure invariants. |
| R6 | The approved accessibility dependency is not installed and an automated audit alone cannot prove full WCAG conformance. | T2, T15 | Add only the approved dev dependency, test keyboard journeys, and document audit scope and unverified limitations honestly. |
| R7 | Session storage may be corrupted or unavailable, and demo state must not persist longer than a session. | T4, T7, T9–T15 | Validate storage, recover visibly, use memory-only fallback for the tab, and test that no localStorage/cookie/backend fallback exists. |

## 5. Open questions

- **D21 / OQ-1 / F2 — Resolved:** The approved requirements and architecture specify confirmation for a nonempty cart, clearing the entire cart and in-memory address draft on confirmation, a no-op cancellation, immediate empty-cart city change with draft clearing, and active-city switching. No further product decision blocks T13.
- **D22 / FR-34 — Approved:** Reorder adds only the fitting saved quantity up to six per restaurant/offering; skips/explains out-of-city, non-delivering, unavailable, and already-full lines; reports partial reductions; shows a pre-checkout summary; never schedules unavailable lines or submits checkout automatically. FR-18 discovery/cart scheduling is unchanged.
- **F6 — Open, nonblocking:** Whether maximum lengths or normalization rules should be defined for display name, fictional address fields, or feedback comments is `Not Found`. Do not add bounds without human approval.
- **F7 — Resolved:** The 19 original local images and mappings in `docs/mealmap/asset-manifest.md` are approved and must remain unchanged; no numeric image-size/loading limit is required. Other files under `src/resources/` remain unapproved.
- **F9 — Approved architecture contract:** City-confirm, checkout, and reorder commands read latest canonical state, not render snapshots; stale or newly ineligible checkout/reorder is rejected or recomputed with a visible review message; cancellation is a no-op. In-memory transition publication is not a claim of database-style atomic `sessionStorage` writes.
- **Plan approval — Resolved:** Kishore-K_epam approved this amended plan and authorized the T4/T11 follow-ups plus T12/T13/T15/T16. T14 is already complete; no unrelated task is newly authorized.
- Resolved: scheduled items use the non-calendar label “Available tomorrow”; no date, timezone, or locale is calculated, and no fulfillment is implied.

## 6. Known limitations

- The 19 images listed in `docs/mealmap/asset-manifest.md` are approved for the recorded mappings and must be used unchanged; catalog/application binding remains a verification task and other files under `src/resources/` remain unapproved.
- The repository contains partial application modules; their presence does not establish D21/D22/F9 behavior. Current implementation gaps are recorded in [architecture.md](architecture.md) §10 and require task-level verification. The UI and order-history feature notes now reflect the approved D21/D22 decisions; they do not establish that the implementation matches those decisions.
- No numeric performance target is specified (NFR-9); this plan introduces none.
- Scheduled-for-tomorrow is display-only demo metadata and is session-only; there is no fulfillment.
- Payment is an explicit simulation only; no payment fields, provider, or real payment data are in scope.
- D21 city editing and D22 reorder behavior are approved design/requirements but do not establish runtime behavior. F6 remains open but nonblocking unless bounds are introduced; F7 is resolved as recorded above. The amended plan is approved; the selected tasks still require implementation and verification.

## 7. Reviewer checklist

- [x] Every requirement ID appears in at least one task.
- [x] Each task depends only on earlier tasks; unrelated tasks have no invented dependency.
- [x] Each task has a measurable verification step.
- [x] Every task changing behavior, configuration, or an API names direct documentation updates.
- [x] Every architecture component C1–C10 is represented.
- [x] Blocked tasks name their blockers and human unblocking conditions.
- [x] Asset checklists and approved asset/mapping constraints are explicit; there is no unresolved asset-delivery gate and no placeholder imagery is planned.
- [x] D21/OQ-1/F2 is resolved; F6 remains open but nonblocking unless input bounds are introduced; F7 is resolved, and no numeric image-size/loading budget is required.
- [x] D22/FR-34 and F9 latest-state command behavior are explicitly planned with measurable verification criteria and no database-style atomic sessionStorage claim.
- [x] The approved `@axe-core/playwright` addition is planned but has not been installed.
- [x] Approved combined-subtotal charge math, explicit simulated outcomes, exact failure message, and blocked-item retention are preserved.
- [x] Human approved this amended plan and selected the T4/T11 follow-ups plus T12/T13/T15/T16; T14 is already complete. Requirements/architecture approval alone would not have substituted for plan approval.

---

## Approved amendment — restaurant menu price sorting (EPMCDMETST-74137)

- **Based on:** approved [FR-39](requirements.md#approved-amendment--restaurant-menu-price-sorting-epmcdmetst-74137), the approved [menu price sorting architecture amendment](architecture.md), and the approved [design-review amendment](design-review.md#amendment-review--restaurant-menu-price-sorting-epmcdmetst-74137), including F15/F16 and DD11.
- **Stage approvals:** The user confirmed approval of the FR-39 requirements amendment, architecture amendment, and design-review amendment on 2026-11-29. These approvals do not approve this plan.
- **Status:** **Approved**
- **Plan approval:** Kishore-K_epam, 2026-11-29.
- **Implementation status:** T19 and T20 were separately authorized and completed on 2026-11-29. Focused component tests, typecheck, and the focused keyboard browser test passed; see [discovery notes](docs/mealmap/discovery.md#t19-verification-2026-11-29). Code review and verification remain pending.

This amendment adds tasks for FR-39 only and preserves all earlier approved plan content above verbatim. It reuses the existing shared menu-sort state and `filterAndSortMenuItems` behavior, as directed by the architecture. Approval of this plan would **not** itself authorize starting implementation tasks; separate human authorization is still required.

### 1. Task list (in dependency order)

| ID | Task | Requirement IDs | Depends on | Files expected to change | Verification step | Docs to update |
|---|---|---|---|---|---|---|
| T19 | Add a price-sort control inside each expanded restaurant menu, after the restaurant name, offering Price: Low to High and Price: High to Low. Reuse the current shared menu-sort state and `filterAndSortMenuItems` selector so a choice is reflected in every restaurant menu and the global menu results. Preserve the current initial popularity-first order, existing global menu and restaurant popularity controls, and visible active-sort indication. Apply sorting to the already search- and dietary-filtered items without clearing either filter. Do not change sort-state lifetime or other session behavior. | FR-39, FR-13, FR-11, FR-12; NFR-1, NFR-7 | none | `src/features/discovery/DiscoveryScreen.tsx`, `src/test/discovery/DiscoveryScreen.test.tsx`, `e2e/discovery.spec.ts` | Add focused RTL/component coverage for both price directions selected from restaurant-menu controls and the global control, shared results across menus/global results, unchanged initial order before a price choice, and preserved active search/dietary filters. Verify existing popularity controls and visible active-sort indication remain. Cover keyboard use under existing NFR-1 criteria and the feature tests required by NFR-7. Do not add equal-price tie assertions or price/currency validation cases. | T20 (`docs/mealmap/discovery.md`) |
| T20 | Document the per-restaurant controls, shared sort behavior, preserved initial/global/popularity behavior, and search/dietary-filter interaction. Update only after T19 behavior is implemented and verified; report checks as run only when actually observed. | FR-39, FR-13, FR-11, FR-12 | T19 | `docs/mealmap/discovery.md` | Review the updated discovery documentation against the approved requirements, architecture and implemented behavior; confirm it does not claim unrun checks or introduce persistence, pricing, tie-breaking, or extra accessibility requirements. | `docs/mealmap/discovery.md` |

### 2. Dependency graph

```text
T19 ──> T20
```

T19 has no prerequisite task in this amendment. T20 documents T19 and therefore depends on its completion.

### 3. Blocked tasks

| Task | Blocked by | Unblock condition |
|---|---|---|
| T19 | None; completed after separate human authorization. | Not applicable. |
| T20 | None; T19 completed and T20 was separately authorized. | Not applicable. |

### 4. Risks

| ID | Risk | Affected tasks | Mitigation |
|---|---|---|---|
| R19-1 | A restaurant-menu control could diverge from other menus or the global menu results, contrary to the approved shared-state design. | T19, T20 | Exercise both price choices from restaurant and global controls and confirm the same results/order are reflected everywhere. Keep the existing sort-state lifetime; per F15/DD11, add no navigation or persistence behavior. |
| R19-2 | A new control could change the initial popularity order, reset active filters, or regress existing sort controls/indication. | T19, T20 | Verify the unselected initial order, search and dietary filters, global menu sort, restaurant popularity sort, and visible active-sort indication. |
| R19-3 | Repeated controls could regress existing keyboard accessibility. | T19 | Verify keyboard operation against the existing NFR-1 requirements. Per F16/DD11, do not add feature-specific accessibility requirements. |

### 5. Open questions

- No product decision is open for this amendment. Do not infer persistence, price validation, currency handling, equal-price tie-breaking, or additional accessibility requirements.

### 6. Known limitations

- Current source is evidence for planning only, not proof that FR-39 is implemented. The existing discovery screen has a global menu-sort control and shared menu results; the planned change adds the per-restaurant control.
- The scope is limited to the approved menu-price-sorting behavior and its direct documentation. It does not change catalog data, sort-state lifetime, or any other session behavior.
- No price validation, currency change/conversion, equal-price tie-breaking, persistence, reset control, or feature-specific accessibility requirement is introduced.
- No implementation, tests, or verification were performed when this plan was drafted.

### 7. Reviewer checklist

- [x] Amendment-scope requirements FR-39, FR-13, FR-11, FR-12, NFR-1, and NFR-7 are covered by a task.
- [x] Tasks are dependency-ordered and each has a verification step.
- [x] The behavior-changing task has an explicit associated documentation task.
- [x] F15/DD11 sort-state lifetime and F16/DD11 accessibility decisions are retained.
- [x] Blocked gates, risks, and scope limits are recorded.
- [x] Human has approved this plan amendment.
- [x] Human separately authorized T19 and T20; plan approval alone did not authorize implementation.

---

## Approved amendment — dedicated restaurant detail/menu view (EPMCDMETST-74560)

- **Based on:** approved [FR-40/FR-41 and NFR-12/NFR-13](requirements.md); approved [architecture decisions D23-D28](architecture.md#18-decisions-proposed-for-human-review); approved [design-review F17/DD15](design-review.md#amendment-review--dedicated-restaurant-detailmenu-view-epmcdmetst-74560).
- **Stage approvals:** Requirements, architecture, design review, and this plan amendment were approved by Kishore-K_epam on 2026-11-29. Plan approval does not authorize implementation.
- **Status:** **Approved**
- **Implementation status:** T74560-1 and T74560-2 were separately authorized and completed on 2026-11-29. The human also authorized updates to affected cart/checkout tests and the asset checklist. Code review and formal verification were accepted by Kishore-K_epam; see [testing notes](docs/mealmap/testing.md#t74560-2-current-verification).
- **Scope boundary:** This amendment plans only EPMCDMETST-74560. It does not add routing, browser history, persistence/view-state storage, dependencies, backend/network behavior, or new cart/favorites/engagement features.

This plan adds a dedicated detail/menu presentation inside the mounted discovery feature and a direct documentation update. It preserves the approved search, dietary filter, restaurant/menu sort, cart, favorite, and engagement behavior. It also preserves the list-only favorite decision and the existing item engagement/cart operations.

### 1. Task list (in dependency order)

| ID | Task | Requirement IDs | Depends on | Files expected to change | Verification step | Docs to update |
|---|---|---|---|---|---|---|
| T74560-1 | Replace the current inline `View menu` expansion with transient list/detail state owned by the mounted discovery screen (D23). Activating the existing **View menu** control must replace the restaurant-list/menu-results area with a separate detail region showing the selected restaurant's name and filtered/sorted menu; do not expand a section inside the list. Reuse the selected restaurant ID and revalidate it against the canonical active city/catalog (D26); an invalid/stale ID must recover through the existing status pattern and must not render another restaurant's menu. Add a semantic **Back to restaurants** control that restores the existing location, search, dietary filter, restaurant order, shared menu sort, and existing cart/favorite/item-engagement state. Preserve existing sort/cart behavior and cross-feature panels. Keep the shared search/diet/sort and profile/cart/order controls available in detail (D24). Reuse the shared menu-sort state and `filterAndSortMenuItems` selector, with the menu sort control after the restaurant name in detail (D25); do not create per-detail sort state or reset approved sort/filter values. Do not render the restaurant favorite toggle in detail (D28), but retain it on list cards and preserve favorite state across entry, return, and reopening. Keep existing item engagement and cart controls consistent with list behavior. Move focus to the detail heading on entry (D27). On ordinary Back, restore focus to the originating **View menu** button; if that button is absent, move focus to the restaurant-list heading. When the active city changes while detail is open, return to the new city's list, clear stale detail identity, and use the heading fallback for focus (D26/D27). Exercise desktop/mobile and keyboard layouts, native control semantics, visible focus, and no horizontal overflow. | FR-40, FR-41, NFR-12, NFR-13 | none | `src/features/discovery/DiscoveryScreen.tsx`, `src/features/discovery/useRestaurantFavorites.ts` only if evidence-based reuse/adaptation is required, `src/styles/app.css`, `src/test/discovery/DiscoveryScreen.test.tsx`, `e2e/discovery.spec.ts` | Run and report focused RTL/component coverage for: no inline menu expansion and list area replacement; selected name/menu; active search/dietary filter applied in detail; shared menu sort initial state and both approved directions; Back restoration of location/query/diet/restaurant and menu sort/cart/favorite/engagement state; selecting a second restaurant; stale/invalid ID recovery; city change returns to the new city's list and clears stale detail; focus heading on entry, originating button on ordinary return, and list heading fallback when origin/city changes; keyboard-only entry/menu-use/Back/second selection; narrow/mobile and desktop/no-overflow; list-only favorite control and unchanged item reactions; no new storage key, route, or dependency. If browser E2E is authorized after the implementation plan gate, add it to `e2e/discovery.spec.ts`; report browser checks only if actually run. | T74560-2 (`docs/mealmap/discovery.md`, `docs/mealmap/ui-and-navigation.md`, `docs/mealmap/testing.md`, `docs/mealmap/session-state.md`) |
| T74560-2 | Document the dedicated detail/list journey only after T74560-1 behavior is implemented and verified. Update the discovery, UI/navigation, testing, and session-state documentation to replace prior inline-expansion descriptions with the separate detail view, Back/return state, city-change/focus behavior, shared controls/sort/filter/cart/favorites/engagement preservation, list-only favorite control, responsive/keyboard verification, and no-routing/no-persistence/no-dependency conclusions. | FR-40, FR-41, NFR-12, NFR-13 | T74560-1 | `docs/mealmap/discovery.md`, `docs/mealmap/ui-and-navigation.md`, `docs/mealmap/testing.md`, `docs/mealmap/session-state.md` | Documentation review confirms claims match T74560-1 code and approved requirements/architecture; relative links resolve; inline menu descriptions are reconciled; no test pass or formal accessibility conformance is claimed unless observed; no routing/persistence/new dependency/backend/cart/favorite/engagement feature is documented. Report only checks actually run. | `docs/mealmap/discovery.md`, `docs/mealmap/ui-and-navigation.md`, `docs/mealmap/testing.md`, `docs/mealmap/session-state.md` |

### 2. Dependency graph

```text
T74560-1 ──> T74560-2
```

T74560-2 documents T74560-1 and therefore cannot start until T74560-1 is implemented and its verification evidence is available.

### 3. Blocked tasks

| Task | Blocked by | Unblock condition |
|---|---|---|
| T74560-1 | None; completed after separate human authorization. | Not applicable. |
| T74560-2 | None; T74560-1 completed and T74560-2 was separately authorized. | Not applicable. |

### 4. Risks

| ID | Risk | Affected tasks | Mitigation |
|---|---|---|---|
| R74560-1 | Replacing inline expansion may leave stale inline T19/T20 or other discovery behavior, especially shared menu sort. | T74560-1, T74560-2 | Make detail entry/back/list replacement explicit and reconcile inline-expansion code/tests/docs. Reuse the existing shared `menuOrder`, search/diet filter, cart, favorite and engagement state; do not introduce parallel state. |
| R74560-2 | City change or stale identity may leave detail open or render another restaurant. | T74560-1 | Revalidate selected ID against canonical active city/catalog and return to the new city's list on city change; use existing recoverable status behavior for invalid IDs. |
| R74560-3 | Focus can be lost if the originating button is absent or city/state rerender removes it. | T74560-1, T74560-2 | Move focus to the detail heading on entry; return to the originating button when present or to the restaurant-list heading as fallback. Verify city-change and ordinary-return paths. |
| R74560-4 | Mobile/keyboard/layout behavior or shared controls could regress approved discovery behavior. | T74560-1, T74560-2 | Use native controls and existing focus styling; verify keyboard entry/use/return/second selection and 375px/1280px layouts without overflow. Do not infer formal conformance from automated checks. |
| R74560-5 | Documentation or tests could imply the favorite toggle exists in detail or that tests passed without execution. | T74560-1, T74560-2 | Keep the toggle list-card-only per D28; verify list/detail state; report only tests and checks actually run. |

### 5. Open questions

- No ticket-specific product decision remains open: D23-D28 and F17/DD15 resolve view state, city change, focus, shared controls, sort placement, and list-only favorites.

### 6. Known limitations

- At planning time, `src/features/discovery/DiscoveryScreen.tsx` used inline menu expansion. T74560-1 replaced that presentation; verification evidence is recorded in [testing notes](docs/mealmap/testing.md#t74560-2-current-verification).
- Existing T19 and T20 describe inline-expanded per-restaurant price controls. They remain pre-existing approved/completed plan content and must be reconciled, not silently overwritten, by this separate amendment.
- No routing, browser-history API, view persistence key, backend call, network behavior, new dependency, or unrelated feature is planned.
- No formal accessibility certification or unrun test pass is claimed. Existing code/tests are evidence for planning only.

### 7. Reviewer checklist

- [ ] Every ticket requirement ID appears in at least one task.
- [ ] Each task depends only on earlier tasks.
- [ ] Each task has a verification step.
- [ ] The behavior-changing task has direct matching documentation tasks.
- [ ] City change, stale identity, focus fallback, keyboard, responsive behavior, and list-only favorite control are explicit.
- [ ] Existing search/diet/sort/cart/favorite/engagement behavior is preserved.
- [ ] Blocked tasks are listed with explicit unblock conditions.
- [x] Human has approved this plan before implementation.
- [x] Human separately authorized implementation of T74560-1 and T74560-2.
