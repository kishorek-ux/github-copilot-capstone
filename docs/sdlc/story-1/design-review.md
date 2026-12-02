# Design review: Add a menu item to the cart

- **Reviewed document:** `architecture.md` (Proposed; version/date: Not Found)
- **Reviewer (human):** Not Found until the human confirms the review
- **Review status:** Complete

## 1. Findings
| ID | Finding | Severity (High / Medium / Low) | Evidence (file or section) | Status (Confirmed / Uncertain) |
|---|---|---|---|---|
| F1 | Assumption A1 (one restaurant per menu file) conflicts with FR-4. FR-4 says an item from another restaurant must trigger a clear-cart prompt. With one restaurant in the data, that case can never occur, so FR-4 is untestable as written. | High | `requirements.md` FR-4; `architecture.md` section 8 (A1) and section 2 (CartModel) | Confirmed |
| F2 | FR-4 requires the clear-cart prompt, but the interfaces have no operation to clear or replace the cart. Section 2 mentions the prompt, and section 5 defines no `clear` or `replace` call. | Medium | `requirements.md` FR-4; `architecture.md` sections 2 and 5 | Confirmed |
| F3 | Cart lines do not say whether `priceMinor` is copied when an item is added or read from the menu each time. If the menu changes while a cart exists in `sessionStorage`, totals can change unexpectedly or a stored line can point to a missing item. | Medium | `architecture.md` section 5 (`addItem`, `total`) and section 6 (cart key) | Confirmed |
| F4 | Duplicate `id` values in the menu JSON would break the merge rule (FR-2). Section 5 says MenuRepository validates the data but does not list duplicate IDs as a check. | Medium | `architecture.md` section 5 (`loadMenu`); `requirements.md` FR-2 | Confirmed |
| F5 | The offline message (AD9, A4) is misleading. The menu is bundled and the app makes no network calls, so the menu cannot be "offline". The only failure is a malformed bundled file, which the customer cannot fix. | Medium | `architecture.md` sections 5 and 7 (AD9, A4); no network interface in section 5 | Uncertain (needs the human to choose the wording or the failure message) |
| F6 | Stored cart data in `sessionStorage` is not validated when read. A corrupt or edited value could create negative or non-integer totals. Section 5 says a corrupt value "starts empty", but it does not say how partial corruption is detected. | Medium | `architecture.md` section 5 (`save`/`load`) | Confirmed |
| F7 | NFR-1 (500 ms) has no design element or measurement approach. Unit tests cannot measure the UI update time. | Low | `requirements.md` NFR-1; `architecture.md` section 10 | Confirmed |
| F8 | NFR-2 (accessibility) names no requirements for the +/- controls, disabled items, or the empty messages (accessible names, focus order, live region for the total). | Low | `requirements.md` NFR-2; `architecture.md` section 2 | Confirmed |
| F9 | Vite, Vitest, and Playwright (AD8) were chosen without version or security checks. Dependency risk is not assessed. | Low | `architecture.md` section 3 (AD8), section 10 | Uncertain (versions not checked; no network access allowed) |
| F10 | Rendering menu names and prices is safe only if React's default escaping is kept. The architecture does not forbid raw HTML rendering. | Low | `architecture.md` section 2 (MenuView) | Confirmed |
| F11 | The architecture has no server-side re-pricing step. This is acceptable now (no checkout), but must be added before any payment or order work. | Low | `architecture.md` section 1; `requirements.md` section 8 (checkout out of scope) | Confirmed |

## 2. Requirement coverage
| Requirement ID | Covered by component | Gap? |
|---|---|---|
| FR-1 | MenuView, PriceFormatter | No |
| FR-2 | CartModel.addItem | Gap: duplicate IDs (F4) |
| FR-3 | CartModel.total, CartView | No |
| FR-4 | CartModel (DIFFERENT_RESTAURANT error) | Gap: data contract (F1) and clear operation (F2) |
| FR-5 | CartStorage (sessionStorage) | Partial: corrupt data (F6) |
| FR-6 | CartModel.increase, addItem (silent cap) | No |
| FR-7 | MenuView, CartModel.addItem (ITEM_UNAVAILABLE) | No |
| FR-8 | MenuRepository, MenuView | Partial: wording and offline case (F5) |
| FR-9 | CartView, CartModel.total | No |
| FR-10 | CartModel.decrease | No |
| NFR-1 | Not designed | Gap (F7) |
| NFR-2 | MenuView, CartView (named only) | Gap: detail (F8) |

## 3. Risks
| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| RK1 | Scope mismatch on restaurants (F1) causes rework after implementation begins. | High | High | Human decides the restaurant model before planning. | Human |
| RK2 | Stored cart data is out of date or corrupt, giving wrong totals (F3, F6). | Medium | Medium | Store price snapshot and validate on read. | Architect |
| RK3 | Malformed or duplicate menu data gives wrong or broken views (F4). | Medium | Medium | Validate in MenuRepository and reject bad data. | Architect |
| RK4 | Accessibility gaps fail NFR-2 at verification (F8). | Medium | Low | Add accessibility details to the architecture and test in E2E. | Architect |
| RK5 | Unchecked dependency versions carry known vulnerabilities (F9). | Low | Medium | Run an audit when installing, after approval. | Planner |

## 4. Agreed decisions
| # | Decision | Finding(s) addressed | Decided by / date |
|---|---|---|---|
| DD1 | One restaurant per app. FR-4 (clear-cart prompt) is removed from scope. `requirements.md` updated and re-approved in chat. | F1, F2 (F2 no longer needs a clear operation) | Kishore-K_epam (chat), 2026-11-20 |
| DD2 | Failure message is "Menu is currently unavailable. Please try again later." | F5 | Kishore-K_epam (chat), 2026-11-20 |
| DD3 | Apply the confirmed fixes to `architecture.md`: F3, F4, F6, F7, F8, F10 (F2 superseded by DD1). | F3, F4, F6, F7, F8, F10 | Kishore-K_epam (chat), 2026-11-20 |
| DD4 | Run a dependency audit when Vite, Vitest, and Playwright are installed. Installing itself still needs separate approval. | F9 | Kishore-K_epam (chat), 2026-11-20 |

## 5. Required changes to architecture.md
- [x] F1: restaurant model set to one restaurant (AD10, A5).
- [x] F2: superseded by DD1. No clear operation is added.
- [x] F3: price snapshot stored in each cart line (AD11, `addItem`).
- [x] F4: duplicate item IDs rejected in `loadMenu`.
- [x] F5: message changed (AD9, A4, `loadMenu`).
- [x] F6: stored cart lines validated on load (`save`/`load`).
- [x] F7: NFR-1 measurement approach added (section 10).
- [x] F8: accessible names, focus order, and live region added (section 2).
- [x] F9: audit at install time recorded (DD4). The audit runs only after install approval.
- [x] F10: plain-text rendering only (MenuView row).
- [x] F11: noted for later. Server-side re-pricing is needed before checkout (out of scope now).

## 6. Open questions
- None blocking. Architecture approval (`architecture.md`, Proposed) is still needed. Installing packages still needs explicit approval.

## 7. Known limitations
- No code exists, so implementation quality was not reviewed.
- Package versions and security advisories were not checked. The review did not access the network.
- The review covers documents only.
- The review changes `requirements.md` only after the human's approval in chat (DD1, D7).

## 8. Affected documentation
- `architecture.md`: updated for DD1 to DD4 (sections 2, 4, 5, 7, 8, 9, 10).
- `requirements.md`: FR-4 marked removed, D3 and D7 updated, approval line updated (DD1).

## 9. Reviewer checklist
- [x] Every finding has a severity and a status.
- [x] Uncertain findings were not treated as resolved.
- [x] Every agreed decision names the human who made it.
- [x] Required changes were applied to `architecture.md`. (F9 is recorded in section 10.)
- [x] All requirements have coverage or a recorded gap.

## 10. Implementation review follow-up (2026-11-20)

This section records the status of the code-review findings (F-xx) against the implementation. The F-xx IDs come from the implementation code review. They are different from the design-review findings F1 to F11 above.

Source note: the original code-review report is not in the repository. The text for each finding below is taken from the remediation record and from the references in `requirements.md` (D8, D9) and `architecture.md` (AD12, AD13). Evidence is cited by file and line. Sections 1 to 9 above are unchanged. Where they describe the state at review time (for example, section 6 says architecture approval is still needed), `architecture.md` header records approval on 2026-11-20.

Status values: Addressed, Partly addressed, Deferred, Open, Superseded.

| ID | Status | Evidence and rationale |
|---|---|---|
| F-01 | Addressed | `e2e/cart.spec.ts` lines 16 to 40 assert the exact `Total:` text in the live region, not a unit price. The E2E suite passed on 2026-11-20. |
| F-02 | Addressed | Removed the 500 ms click-to-assert timing claim. Decision D9 (`requirements.md`) and AD13 (`architecture.md`). No replacement timing claim (Q14 open). |
| F-03 | Addressed | Decision D8 (`requirements.md`) sets the empty-menu message to "Not Available Now". `src/components/MenuView.tsx` renders it. |
| F-04 | Addressed | Decision D8 and AD12 (`architecture.md`) resolve the FR-7 and FR-8 conflict for all-unavailable menus. Covered by `src/menuRepository.test.ts` line 19 and the component test in `src/components/MenuView.test.tsx`. |
| F-05 | Addressed | Focus moves to the replacement line, or to the Cart heading when the cart is empty. Covered by `src/components/CartView.test.tsx` lines 32 and 44 and by the focus E2E test at `e2e/cart.spec.ts` line 43. |
| F-06 | Addressed | `.gitignore` added. `git check-ignore` reported `node_modules`, `dist`, `test-results`, `playwright-report`, and `coverage` as ignored. `src`, `e2e`, `docs`, and `.github` are not ignored. |
| F-07 | Open | Process item, not an application defect. The `.github/` toolkit changes are kept separate from the food-app change. They were not staged, reverted, or altered. Decide how to commit them separately. |
| F-08 | Partly addressed | Covered: zero items, all unavailable, malformed JSON, missing restaurant name, empty IDs and names, missing items list, non-boolean `available`, non-integer, negative, and unsafe-integer menu prices, duplicate IDs (`src/menuRepository.test.ts`); invalid JSON, non-array, duplicate line, unknown item, quantities 0, 1.5, and 9, missing fields, empty name, unsafe price, storage throws, stale read (`src/cart/cartStorage.test.ts`). Open: no E2E test for empty-menu, all-unavailable, or menu-failure flows (E2E uses the bundled menu only); the menu-failure message is covered only by `src/App.test.tsx` line 18; no explicit test for an item with a missing `available` or `name` key; no storage test for a negative price. |
| F-09 | Addressed (regression test) | Stale read after a failed write is fixed in `src/cart/cartStorage.ts`. Regression test: `src/cart/cartStorage.test.ts` line 81, which passes. No red-green check was run, so the test was not shown to fail before the fix. |
| F-10 | Addressed | Safe-integer checks: `src/cart/cartStorage.ts` and `src/menuRepository.ts`. Tests: `src/cart/cartStorage.test.ts` line 95 and `src/menuRepository.test.ts` line 68. |
| F-11 | Addressed | Non-empty item IDs, names, and restaurant fields. Tests: `src/menuRepository.test.ts` lines 47, 52, and 57; `src/cart/cartStorage.test.ts` line 95. |
| F-12 | Deferred | Validation logic is duplicated between `src/menuRepository.ts` and `src/cart/cartStorage.ts`. No user-visible defect. Refactor later. |
| F-13 | Addressed per remediation record | Test rename and edge-case tests. The original finding text is not in the repository, so its full scope cannot be verified here. |
| F-14 | Deferred | `src/cart/cartModel.ts` error codes are not shown in the UI. `src/hooks/useCart.ts` writes storage after rejected actions. No user-visible defect in the current app. |
| F-15 | Open (deferred) | `parseMenuText` in `src/menuRepository.ts` line 41 is exported and used only by tests. Remove or keep as a test seam later. |
| F-16 | Open (deferred) | `defaultStore` in `src/hooks/useCart.ts` line 12. The store is already injectable through `useCart(menu, store)` (line 14). |
| F-18 | Addressed | Application documentation is `docs/APP.md` (decision D10, `requirements.md`). The root `readme.md` is not changed. |
| F-19 | Deferred | `playwright.config.ts` line 14 sets `reuseExistingServer: !process.env.CI`. Deferred by user decision. No change in the documentation pass. |
| F-20 | Addressed | `docs/APP.md` does not attribute the failure message to a design-review ID. The `requirements.md` section 9 citation now points to `architecture.md` AD9 (design review F5 and DD2). |
| F-21 | Deferred | Button accessible name is "Add {item.name} to cart" (`src/components/MenuView.tsx` line 24). Considered to meet NFR-2 and Q11. No change made. |

Not recorded: F-17, F-22, F-23, and F-24. No source for these findings was found in the repository or the remediation record. F-22 must not be treated as resolved or as a known finding until its source is located.

Verification for this section (2026-11-20 local run, Windows): `npm.cmd test` passed 54 of 54 across 8 files. `npm.cmd audit` reported 0 vulnerabilities. The typecheck and E2E results are recorded in `docs/APP.md`.

