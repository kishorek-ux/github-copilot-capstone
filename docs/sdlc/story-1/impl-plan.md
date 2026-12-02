# Implementation plan: Add a menu item to the cart

- **Based on:** `architecture.md` (Approved, Kishore-K_epam, 2026-11-20) and `design-review.md` (Complete, 2026-11-20)
- **Status:** Approved (Kishore-K_epam, 2026-11-20). Install and Playwright browser download approved for T1 and T12. Amended 2026-11-20 by Kishore-K_epam for D8 to D10 (T1, T2, T4, T7, T9, T12, T13, R2, section 6). Code-review remediation (approved by Kishore-K_epam). At remediation time: typecheck passed, 48 unit and component tests passed across 8 files, 5 E2E tests passed on Chromium, `npm audit` found 0 vulnerabilities. The current test count is in `docs/APP.md`. Completed in remediation: F-01 (exact total assertions in E2E), F-05 (focus after line removal), F-09 (storage stale read after failed write), F-10 (`Number.isSafeInteger`), F-11 (non-empty names and IDs), F-13 (test rename and edge cases), F-20 (AD9 attribution in `docs/APP.md`), `.gitignore` added. Deferred: F-12, F-14, F-15, F-16, F-19, F-21. Status of every review finding is in `design-review.md` section 10.

## 1. Task list (in dependency order)
| ID | Task | Requirement IDs | Depends on | Files expected to change | Verification step | Docs to update |
|---|---|---|---|---|---|---|
| T1 | Scaffold the Vite, React, and TypeScript app with Vitest and Playwright configured. Requires install approval (see section 3). | NFR-2 (tooling only) | none | `package.json`, `tsconfig.json`, `vite.config.ts` (Vitest config lives here, not in a separate file), `playwright.config.ts`, `index.html`, `src/main.tsx` | `npm run build` and `npm test` run with no tests yet; dependency audit (DD4) recorded | `docs/APP.md` (setup commands) |
| T2 | Add the menu data file and its TypeScript types (`priceMinor` integer paise, `available`, one `restaurantName`). | FR-1, FR-7, FR-8 | T1 | `src/data/menu.json`, `src/types.ts` | Type check passes (`tsc --noEmit`) | `docs/APP.md` (menu file contract) |
| T3 | Add the price formatter: integer paise to `INR x.xx`. | FR-1, FR-3 | T1 | `src/format.ts`, `src/format.test.ts` | Unit tests: 0, 12000, 5 paise (INR 0.05), and large values | None (no behaviour change for users beyond T9) |
| T4 | Add MenuRepository: validate the menu. Reject malformed JSON, missing fields, non-integer or negative prices, and duplicate item IDs (F4). Return an empty menu when there are no items. | FR-8 | T2 | `src/menuRepository.ts`, `src/menuRepository.test.ts` | Unit tests: valid menu, zero items, all unavailable, duplicate ID, non-integer price, malformed JSON | `docs/APP.md` (validation rules) |
| T5 | Add CartModel add rules: first add creates a line with quantity 1 and a price snapshot (F3); repeat adds merge; quantity is capped at 3 silently (FR-6); unavailable items are rejected (FR-7). | FR-2, FR-6, FR-7 | T2 | `src/cart/cartModel.ts`, `src/cart/cartModel.test.ts` | Unit tests: first add, merge to 2, fourth add stays at 3 unchanged, unavailable item rejected, snapshot unchanged after menu price change | None |
| T6 | Add CartModel quantity rules and total: increase by 1 up to 3; decrease by 1; decrease at 1 removes the line (D6); total is the sum of snapshot price x quantity (integer paise). | FR-3, FR-6, FR-9, FR-10 | T5 | `src/cart/cartModel.ts`, `src/cart/cartModel.test.ts` | Unit tests: increase, decrease, decrease at 1 removes line, empty total 0, total of two lines | None |
| T7 | Add CartStorage: read and write key `cart` in `sessionStorage`. Fall back to in-memory when storage is unavailable (A3). On load, drop invalid lines (F6); start empty if the JSON is invalid. | FR-5 | T5 | `src/cart/cartStorage.ts`, `src/cart/cartStorage.test.ts` | Unit tests: round trip, invalid JSON starts empty, invalid line dropped, storage throws uses in-memory | `docs/APP.md` (session-only note and A3 fallback) |
| T8 | Add the app state hook: load the cart and menu, call CartModel for each action, save after each change. | FR-2 to FR-5 | T4, T6, T7 | `src/hooks/useCart.ts`, `src/hooks/useCart.test.ts` | Unit tests: add, change, and save are called once per change | None |
| T9 | Add MenuView: name and price per item; Add to cart button; unavailable items shown disabled; zero items show "Not Available Now"; all items unavailable keep names and prices visible with every Add button disabled and "Not Available Now" shown (D8); plain-text rendering only (F10); real buttons with accessible names (F8). | FR-1, FR-2, FR-7, FR-8, NFR-2 | T3, T4, T8 | `src/components/MenuView.tsx`, `src/components/MenuView.test.tsx` | Component tests: names and prices shown, disabled item, zero-item message, all-unavailable (names and prices visible, buttons disabled, message shown), button accessible name | None |
| T10 | Add CartView: lines with quantity, +/- buttons with accessible names, total in an `aria-live="polite"` region (F8), empty-cart message with INR 0.00. | FR-3, FR-9, FR-10, NFR-2 | T3, T6, T8 | `src/components/CartView.tsx`, `src/components/CartView.test.tsx` | Component tests: lines and total shown, empty message, +/- buttons, live region present | None |
| T11 | Wire the app shell: show the "Menu is currently unavailable. Please try again later." message when the menu fails to load (DD2, AD9). | FR-8 (failure case, not in the story) | T9, T10 | `src/App.tsx`, `src/App.test.tsx` | Component test: invalid menu shows the message | None |
| T12 | Add end-to-end tests for the user flows, run against the production build. No timing assertion (D9). | FR-2, FR-3, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, NFR-2 | T11 | `e2e/cart.spec.ts`, `playwright.config.ts` | Playwright run passes; total assertions check the exact total text, not a unit price (F-01) | None |
| T13 | Finalise `docs/APP.md`: setup, run, test commands, menu file, session-only cart, A3 fallback. The root `readme.md` is not changed (D10). | Documentation for all | T12 | `docs/APP.md` | Review that every command in `docs/APP.md` was run | `docs/APP.md` |

## 2. Dependency graph
```
T1 (scaffold)
├── T2 (menu data + types)
│   ├── T4 (MenuRepository) ─────────────┐
│   └── T5 (cart add rules)             │
│       ├── T6 (cart quantity + total)  │
│       │   └── T10 (CartView) ─────┐   │
│       └── T7 (CartStorage)        │   │
│           └── T8 (state hook) ◄───┼───┘ (also needs T4, T6)
│               ├── T9 (MenuView) ◄─ T3 (formatter)
│               └── T10
├── T3 (formatter) ── used by T9, T10
T9 + T10 ── T11 (app shell) ── T12 (E2E) ── T13 (`docs/APP.md` final)
```
Independent once T1 is done: T2 and T3 can run in parallel.

## 3. Blocked tasks
| Task | Blocked by | Unblock condition |
|---|---|---|
| T1 | Resolved: install approved 2026-11-20 (Q-P3). Vite, Vitest, and Playwright are in `package.json`. | Done. |
| T2 to T13 | T1 (dependency) | Resolved: T1 is done. |
| T12 | Resolved: Playwright browser download approved 2026-11-20 (Q-P3). | Done. |
| T2 | Resolved: menu data approved as Spice Garden (Q-P1). `src/data/menu.json` exists. | Done. |

## 4. Risks
| ID | Risk | Affected tasks | Mitigation |
|---|---|---|---|
| R1 | Unchecked dependency versions carry known vulnerabilities (F9). | T1 | Run `npm audit` after each install or upgrade and report the actual output. The 2026-11-20 run found 0 vulnerabilities. |
| R2 | Removed (D9): no timing test is written, so there is no timing flakiness. | None | Not applicable. |
| R3 | Silent cap at 3 (R1 in requirements) confuses customers. | T5, T10 | Accepted (Q12). Revisit after user testing. |
| R4 | Storage and validation rules drift from the architecture. | T4, T7 | Unit tests named after the architecture section (F4, F6). |

## 5. Open questions
- **Q-P1 (resolved, Kishore-K_epam, 2026-11-20):** `src/data/menu.json` uses one restaurant, Spice Garden (North Indian), with items Paneer Butter Masala 240, Dal Makhani 200, Butter Naan 40, Veg Biryani 180 (INR). Other sample restaurants were not selected (D7 kept).
- **Q-P2 (resolved, Kishore-K_epam, 2026-11-20):** Target the latest LTS Node.js and npm. Versions to be recorded at T1.
- **Q-P3 (resolved, Kishore-K_epam, 2026-11-20):** Install of Vite, Vitest, and Playwright approved (runs DD4 audit). Playwright browser download approved for T12.

## 6. Known limitations
- Not Found: a CI configuration. No CI runs are planned in this plan.
- The FR-4 cross-restaurant prompt is removed (D7), so no task covers it.
- No timing claim is made for NFR-1 (D9). A valid measurement method is open (Q14).
- Application documentation is `docs/APP.md` (D10); the root `readme.md` is not changed.
- Server-side re-pricing (F11) is out of scope until checkout exists.

## 7. Reviewer checklist
- [x] Every requirement ID appears in at least one task (FR-1 to FR-3, FR-5 to FR-10, NFR-1, NFR-2; FR-4 removed per D7).
- [x] Each task depends only on earlier tasks.
- [x] Each task has a verification step.
- [x] Every behaviour, configuration, or API change has a documentation task (T3/T13 and T4, T7, T13 README updates).
- [x] Blocked tasks are listed with unblock conditions.
- [x] Human has approved the plan before implementation (Kishore-K_epam, 2026-11-20).
