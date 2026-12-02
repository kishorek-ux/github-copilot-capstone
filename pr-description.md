# Add session-only restaurant favorites

**Status:** Approved by Kishore-K_epam, 2026-11-26. Scope: EPMCDMETST-74138 favorites changes only.

## What was built and why

Restaurant-list cards can mark or unmark a favorite and show its state. Favorites are session-only; if session storage is unavailable, the app warns that they last only while the page remains open. See [FR-38](requirements.md) and the [favorites architecture amendment](architecture.md).

## Changes made

The worktree contains additional pre-existing changes and untracked files. This list describes the favorites work, not an independently isolated PR diff. A human must select and review the intended changes.

| File | Change type | Reason |
|---|---|---|
| [requirements.md](requirements.md) | Modified for this task | Record approved FR-38 and the storage-failure clarification. |
| [architecture.md](architecture.md) | Modified for this task | Record the approved favorites design. |
| [design-review.md](design-review.md) | Modified for this task | Record review finding F14 and its resolution. |
| [impl-plan.md](impl-plan.md) | Modified for this task | Record approved task T18 and verification status. |
| [sessionStore.ts](src/state/sessionStore.ts) | Modified for this task | Add a validated, separate favorites session domain. |
| [useRestaurantFavorites.ts](src/features/discovery/useRestaurantFavorites.ts) | Added for this task | Manage favorites and visible recovery notices. |
| [DiscoveryScreen.tsx](src/features/discovery/DiscoveryScreen.tsx) | Modified for this task | Show the restaurant-list toggle and its state. |
| [sessionStore.test.ts](src/test/state/sessionStore.test.ts) | Modified for this task | Cover the new domain in existing storage tests. |
| [DiscoveryScreen.test.tsx](src/test/discovery/DiscoveryScreen.test.tsx) | Modified for this task | Cover toggle, persistence, invalid data, and fallback. |
| [discovery.spec.ts](e2e/discovery.spec.ts) | Modified for this task | Check toggling, reload, and a fresh browser context. |
| [discovery.md](docs/mealmap/discovery.md) | Modified for this task | Describe favorites and verification. |
| [session-state.md](docs/mealmap/session-state.md) | Modified for this task | Document the separate persisted domain and recovery. |

## Test evidence

| Check (command) | Run? | Result | Output |
|---|---|---|---|
| `npm.cmd run typecheck` | Yes | Exit 0 | `tsc --noEmit` completed without diagnostics. |
| `npm.cmd test -- src/test/state/sessionStore.test.ts src/test/discovery/DiscoveryScreen.test.tsx src/test/engagement/EngagementFeature.test.tsx` | Yes | Exit 0 | `Test Files  3 passed (3)`; `Tests  81 passed (81)` |
| `npm.cmd run test:e2e -- e2e/discovery.spec.ts --grep "toggles restaurant favorites"` | Yes | Exit 0 | `1 passed (9.1s)` |
| `npm.cmd test` | Yes | Exit 0 | `Test Files  18 passed (18)`; `Tests  160 passed (160)` |
| `npm.cmd run test:e2e -- e2e/discovery.spec.ts e2e/t15-cross-feature.spec.ts` | Yes | Exit 0 | `9 passed (51.9s)` |

Checks not run, and why:
- Full browser suite: focused discovery and cross-feature checks were authorized instead.
- Favorites-specific keyboard journey and axe audit of the favorited state: not included in the authorized checks.
- Live dependency vulnerability check: network access was not authorized for that purpose.

## Affected documentation

| Document | Updated? | Evidence |
|---|---|---|
| [discovery.md](docs/mealmap/discovery.md) | Yes | [DiscoveryScreen.tsx](src/features/discovery/DiscoveryScreen.tsx), [useRestaurantFavorites.ts](src/features/discovery/useRestaurantFavorites.ts) |
| [session-state.md](docs/mealmap/session-state.md) | Yes | [sessionStore.ts](src/state/sessionStore.ts) |
| SDLC artifacts above | Yes | [FR-38](requirements.md), [architecture amendment](architecture.md), [F14](design-review.md), [T18](impl-plan.md) |

## Known limitations

- Jira comments and linked details were not verified; the issue description and acceptance criteria were observed in the open browser page.
- Storage failure limits favorites to the open page; the app displays a warning.
- Full browser coverage and a favorites-specific accessibility journey remain unverified. The existing axe audit is not a formal accessibility assessment.
- The unrelated input-validation finding F6 remains open in [design-review.md](design-review.md).
- The existing worktree contains unrelated changes, so the final PR scope is not yet established.

## Reviewer checklist

- [ ] The change matches the approved requirements and architecture.
- [ ] Every changed file appears in "Changes made" with a reason.
- [ ] Test evidence shows real output, not recommendations.
- [ ] Secrets, tokens, and credentials are not present in the diff or output.
- [ ] User input is validated, and error cases are handled.
- [ ] Tests cover the happy path and the Not Found or missing-field cases.
- [ ] Affected documentation is updated and its links resolve.
- [ ] No new dependency was added without approval, and no known-vulnerable version is introduced.
- [ ] Known limitations are acceptable for this merge.

---

# Approved amendment — Add restaurant-menu price sorting (EPMCDMETST-74137)

**Status:** Approved by Kishore-K_epam, 2026-11-29. This amendment is separate from the approved EPMCDMETST-74138 favorites description above; the earlier content is preserved.

## What was built and why

This amendment covers the EPMCDMETST-74137 restaurant-menu price-sorting scope in approved [FR-39](requirements.md) and the approved menu-price-sorting architecture amendment in [architecture.md](architecture.md). It adds low-to-high and high-to-low price choices within each restaurant menu, while keeping the existing order until a price sort is selected. Sorting uses the current filtered menu results and does not reset search or dietary filters. The restaurant-menu controls share sort state with the global menu results, so the selected order stays consistent across those views.

## Changes made

The worktree is dirty and the scoped application files are untracked; a baseline diff isolating this amendment is unavailable. The entries below describe the reported scope, not a verified git diff.

| File | Change type | Reason |
|---|---|---|
| [DiscoveryScreen.tsx](src/features/discovery/DiscoveryScreen.tsx) | Reported change; git status not attributable to this amendment | Add restaurant-menu price-sort controls and shared sort behavior while retaining the existing initial order and filters. |
| [DiscoveryScreen.test.tsx](src/test/discovery/DiscoveryScreen.test.tsx) | Reported change; git status not attributable to this amendment | Cover the discovery-screen sorting behavior. |
| [discovery.spec.ts](e2e/discovery.spec.ts) | Reported change; git status not attributable to this amendment | Cover the shared restaurant-menu sorting behavior in a browser journey. |
| [discovery.md](docs/mealmap/discovery.md) | Reported amendment | Document restaurant-menu sorting behavior and T19 verification. |
| [requirements.md](requirements.md) | Amended | Record the approved EPMCDMETST-74137 requirement, FR-39. |
| [architecture.md](architecture.md) | Amended | Record the approved shared menu-sort design. |
| [design-review.md](design-review.md) | Amended | Record the review for this amendment and its decisions. |
| [impl-plan.md](impl-plan.md) | Amended | Record the approved implementation tasks and verification scope. |

## Test evidence

| Check (command) | Run? (Yes / No) | Result (exit code, pass/fail counts) | Output or CI link |
|---|---|---|---|
| `npm.cmd test -- src/test/discovery/DiscoveryScreen.test.tsx` | Yes | Exit 0; 1 test file, 13 tests passed | `1 test file, 13 tests passed` |
| `npm.cmd run build` | Yes | Exit 0 | `tsc --noEmit` and `vite build`; 63 modules transformed |
| `$env:CI = '1'; npm.cmd run test:e2e -- discovery.spec.ts --grep=shares` | Yes | Exit 0; one passed | `1 passed (6.7s)` |
| Local PowerShell link-target scan | Yes | 38 local targets; no broken targets | Fragment anchors not checked. |

Checks not run, and why:
- Full unit suite and broad browser suite: not run for this verification scope.
- Separate accessibility audit: not run.
- Live dependency vulnerability check: not run.

## Affected documentation

| Document | Updated? | Evidence (file and line) |
|---|---|---|
| [discovery.md](docs/mealmap/discovery.md) | Yes | Restaurant-menu sort description and T19 verification section. |
| [requirements.md](requirements.md) | Yes | Approved EPMCDMETST-74137 amendment, FR-39. |
| [architecture.md](architecture.md) | Yes | Approved menu price sorting amendment and shared sort-state design. |
| [design-review.md](design-review.md) | Yes | EPMCDMETST-74137 review and DD11 decision. |
| [impl-plan.md](impl-plan.md) | Yes | T19/T20 implementation and verification plan. |

## Known limitations

- The worktree is dirty and scoped application files are untracked, so the baseline diff and exact PR file scope could not be isolated. Human review must establish the intended diff before PR creation.
- Full unit and broad browser suites were not run; no separate accessibility audit was performed.
- No live dependency vulnerability check was run. Dependency vulnerabilities are **Not Evidenced** by this verification.
- Jira comments were not displayed and linked details were not verified, as recorded with FR-39 in `requirements.md`.
- The existing open design-review finding F6 remains unresolved: approved input-length and normalization limits for user-entered strings are `Not Found`. It is outside this amendment's scope.
- The code review of the current content found no actionable findings, but the untracked scoped application files could not be compared against a baseline diff.

## Reviewer checklist

The reviewer must complete each item before approving.
- [ ] The change matches the approved requirements and architecture.
- [ ] Every changed file appears in "Changes made" with a reason.
- [ ] Test evidence shows real output, not recommendations.
- [ ] Secrets, tokens, and credentials are not present in the diff or output.
- [ ] User input is validated, and error cases are handled.
- [ ] Tests cover the happy path and the Not Found or missing-field cases.
- [ ] Affected documentation is updated and its links resolve.
- [ ] No new dependency was added without approval, and no known-vulnerable version is introduced.
- [ ] Known limitations are acceptable for this merge.

---

# Open a dedicated restaurant menu view (EPMCDMETST-74560)

**Status: Approved by Kishore-K_epam, 2026-11-29.** This description is separate from the earlier approved descriptions, which are preserved. All reviewer checklist boxes below remain unchecked.

## What was built and why

The approved [FR-40 and FR-41](requirements.md#approved-amendment-dedicated-restaurant-detailmenu-view) replace inline expansion with a separate in-app restaurant detail/menu view entered through **View menu**. Search and dietary filters apply in detail; **Back to restaurants** restores the location and list settings, and another restaurant can be selected. Existing sorting and cart behavior remain available. [NFR-12 and NFR-13](requirements.md#approved-amendment-dedicated-restaurant-detailmenu-view) require desktop/mobile and keyboard operation and automated coverage of that journey.

The approved [architecture amendment, sections 13–18](architecture.md#approved-architecture-amendment-dedicated-restaurant-detailmenu-view-epmcdmetst-74560), keeps discovery mounted and selection transient. Shared search, diet, sort and profile/cart/order controls remain available; the existing shared menu sort and selector are reused. The user chose to return to the new city's list on a city change, focus the detail heading on entry and the originating button or list heading on return, and keep favorites on list cards only. Stale selections recover without showing another restaurant's menu. Existing cart, favorite and engagement state is retained. The approved design adds no routing, browser-history contract, view persistence, dependency, backend, or network integration.

## Changes made

The following is the human-provided ticket scope, not an isolated baseline diff. The worktree is dirty and the relevant files are untracked; a human must select and review the intended diff before any PR. Change types below describe the reported ticket work, not Git add/modify status.

| File | Change type | Reason |
|---|---|---|
| [requirements.md](requirements.md) | Amendment | Record approved FR-40/FR-41, NFR-12/NFR-13 and user clarifications. |
| [architecture.md](architecture.md) | Amendment | Record the approved local list/detail design and D23–D28 decisions. |
| [design-review.md](design-review.md) | Amendment | Record the design review, risks and F17 resolution. |
| [impl-plan.md](impl-plan.md) | Amendment | Record approved and separately authorized T74560-1/T74560-2 work and scope. |
| [src/features/discovery/DiscoveryScreen.tsx](src/features/discovery/DiscoveryScreen.tsx) | Ticket change | Replace inline expansion with detail/back navigation, retained state, stale-selection recovery and focus handling. |
| [src/styles/app.css](src/styles/app.css) | Ticket change | Support the detail layout and responsive presentation. |
| [src/test/discovery/DiscoveryScreen.test.tsx](src/test/discovery/DiscoveryScreen.test.tsx) | Ticket change | Cover navigation, filtering/sorting, retained state, selection recovery and focus. |
| [src/test/cart/CartFeature.test.tsx](src/test/cart/CartFeature.test.tsx) | Ticket change | Adapt cart interaction tests to the detail and return journey. |
| [src/test/checkout/CheckoutFeature.test.tsx](src/test/checkout/CheckoutFeature.test.tsx) | Ticket change | Adapt checkout setup and multi-restaurant interaction to detail navigation. |
| [e2e/discovery.spec.ts](e2e/discovery.spec.ts) | Ticket change | Cover discovery detail navigation, keyboard journeys and responsive behavior. |
| [e2e/cart.spec.ts](e2e/cart.spec.ts) | Ticket change | Adapt browser cart journeys to detail/back navigation. |
| [e2e/checkout.spec.ts](e2e/checkout.spec.ts) | Ticket change | Adapt browser checkout journeys to detail/back navigation. |
| [docs/mealmap/discovery.md](docs/mealmap/discovery.md) | Ticket change | Document the dedicated view, retained behavior and recovery. |
| [docs/mealmap/ui-and-navigation.md](docs/mealmap/ui-and-navigation.md) | Ticket change | Document navigation, responsive behavior and focus decisions. |
| [docs/mealmap/session-state.md](docs/mealmap/session-state.md) | Ticket change | Explain transient view selection and existing state ownership. |
| [docs/mealmap/testing.md](docs/mealmap/testing.md) | Ticket change | Record current verification and coverage limits. |
| [docs/mealmap/asset-checklist.md](docs/mealmap/asset-checklist.md) | Ticket change | Update local asset links in the authorized documentation scope. |
| [pr-description.md](pr-description.md) | Draft appended | Prepare this separate description for human review without changing the prior descriptions. |

## Test evidence

The following are the formal verifier results supplied for this ticket; the available report gives summaries, not complete console logs.

| Check (command) | Run? (Yes / No) | Result (exit code, pass/fail counts) | Output or CI link |
|---|---|---|---|
| `npm.cmd test` | Yes | exit 0 | 18 files, 166 tests passed |
| `npm.cmd run build` | Yes | exit 0 | tsc and vite, 63 modules |
| `$env:CI = '1'; npm.cmd run test:e2e -- discovery.spec.ts cart.spec.ts checkout.spec.ts orders.spec.ts profile.spec.ts t15-cross-feature.spec.ts` | Yes | exit 0 | 20 Chromium tests passed, including 375px/1280px keyboard-only journeys and axe key-screen test |
| Node local link scan | Yes | 160 links checked none broken | Fragment anchors were not checked ([testing.md](docs/mealmap/testing.md#t74560-2-current-verification)). |

The accepted code review found no actionable code findings. Its keyboard/responsive evidence concern was addressed by new tests; the authorized run passed. The separate sort/cart keyboard test programmatically focuses some controls.

Checks not run, and why:
- Full browser suite and other browser engines: outside the authorized focused Chromium verification.
- Manual assistive-technology review and formal accessibility assessment: not performed; automated checks are not a conformance assessment.
- Live vulnerability lookup: not performed; network access was not authorized.
- Baseline comparison of dependencies, routes and persistence: not possible with the dirty/untracked worktree.

## Affected documentation

| Document | Updated? | Evidence (file and line) |
|---|---|---|
| [docs/mealmap/discovery.md](docs/mealmap/discovery.md) | Yes | Detail navigation and recovery: lines 9–13. |
| [docs/mealmap/ui-and-navigation.md](docs/mealmap/ui-and-navigation.md) | Yes | Navigation and focus: lines 15–19. |
| [docs/mealmap/session-state.md](docs/mealmap/session-state.md) | Yes | Transient discovery state: line 13. |
| [docs/mealmap/testing.md](docs/mealmap/testing.md) | Yes | Ticket verification and limitations: lines 9–25. |
| [docs/mealmap/asset-checklist.md](docs/mealmap/asset-checklist.md) | Yes | Local asset references: lines 18–20 and 32. |
| [requirements.md](requirements.md) | Yes | Ticket amendment: lines 266–335. |
| [architecture.md](architecture.md) | Yes | Ticket architecture: lines 198–286. |
| [design-review.md](design-review.md) | Yes | Ticket review decisions and open questions: lines 324–343. |
| [impl-plan.md](impl-plan.md) | Yes | Ticket tasks and scope: lines 169–220. |
| [pr-description.md](pr-description.md) | Yes | This separate, unapproved draft. |

## Known limitations

- The dirty/untracked worktree prevents an isolated baseline diff. The human must establish and review the intended changes; no baseline comparison proving unchanged dependencies, routing or persistence is available.
- The referenced issue screenshot is **Not Found**; comments were not displayed and linked details were not verified. Providing or verifying these remains a non-blocking open question.
- New feature-specific performance targets, error cases and security requirements are **Not Found**; existing approved requirements still apply.
- Unrelated design finding F6 remains open: approved input-length and normalization limits for user-entered strings are **Not Found**.
- Full browser coverage, other engines, manual assistive technology, formal accessibility conformance and a live vulnerability lookup remain unverified. The local link scan did not check fragment anchors.
- Historical plan tasks T19/T20 describe inline presentation; this approved amendment supersedes that presentation without rewriting the earlier approved content.

## Reviewer checklist

The reviewer must complete each item before approving.
- [ ] The change matches the approved requirements and architecture.
- [ ] Every changed file appears in "Changes made" with a reason.
- [ ] Test evidence shows real output, not recommendations.
- [ ] Secrets, tokens, and credentials are not present in the diff or output.
- [ ] User input is validated, and error cases are handled.
- [ ] Tests cover the happy path and the Not Found or missing-field cases.
- [ ] Affected documentation is updated and its links resolve.
- [ ] No new dependency was added without approval, and no known-vulnerable version is introduced.
- [ ] Known limitations are acceptable for this merge.
