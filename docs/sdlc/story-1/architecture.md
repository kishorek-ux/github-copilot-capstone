# Architecture: Add a menu item to the cart

- **Based on:** `requirements.md` (Approved, 2026-11-20, FR-1 to FR-10, NFR-1 to NFR-2)
- **Status:** Approved
- **Approved by / date:** Kishore-K_epam, 2026-11-20

## 1. Overview
A client-only single-page web app. A static JSON menu file for one restaurant is bundled with the app. A React UI renders the menu and cart. A plain TypeScript cart module holds all cart rules (merge, quantity limits, totals) so they can be unit tested without the UI. The cart is stored in `sessionStorage`, which matches the session-only rule in FR-5. There is no backend.

Assumptions in this section are listed in section 8.

## 2. Components
| Component | Responsibility | Requirements covered | Owner / notes |
|---|---|---|---|
| MenuRepository | Loads and validates the static menu JSON. Returns the menu, or an empty result when there are no items. | FR-7, FR-8 | Owns the menu file contract (section 5). |
| CartModel (pure TypeScript) | Add, increase, and decrease quantity. Merge lines. Enforce max quantity 3, remove a line at quantity 1 on decrease, and compute the total. Each line stores a price snapshot taken when the item is added. | FR-2, FR-3, FR-6, FR-9, FR-10 | No UI or storage code. Main unit-test target. |
| CartStorage | Reads and writes the cart to `sessionStorage` and returns an empty cart when nothing is stored. | FR-5 | Thin adapter over `sessionStorage`. |
| PriceFormatter | Formats amounts as `INR x.xx`. | FR-1, FR-3, FR-9 | Shared by the menu and cart views. |
| MenuView | Lists items with name, price, and Add to cart. Zero items: shows "Not Available Now". All items unavailable: keeps names and prices visible, disables every Add to cart button, and shows "Not Available Now" as the availability message (D8). Add to cart and quantity controls are real buttons with accessible names, and keyboard focus order follows the visual order. | FR-1, FR-2, FR-7, FR-8, NFR-2 | React component. Renders menu text as plain text only (no raw HTML). |
| CartView | Lists lines with quantity, the +/- controls, the total, and the empty-cart message. The total sits in an `aria-live="polite"` region so screen readers announce updates. | FR-3, FR-9, FR-10, NFR-2 | React component. |
| App state hook | Connects CartModel and CartStorage to the views. Saves after each change. | FR-2 to FR-5 | Single source of cart state. |

## 3. Technology choices
| Area | Choice | Alternatives considered | Reason | Evidence (file or source) |
|---|---|---|---|---|
| Client platform | Single-page web app in a browser | Server-rendered web app; native or cross-platform mobile | Chosen by the human. | Human answer: "web_spa" |
| UI framework | React with TypeScript | Vue; Angular | Chosen by the human. TypeScript is an assumption (the human answered "React (TypeScript)"). | Human answer: "react"; see assumption A2 |
| Backend | None | Node.js API; Python API; .NET API | Chosen by the human. The story needs no server state (session-only cart, static menu). | Human answer: "none" |
| Cart storage | `sessionStorage` | Server-side session; `localStorage` | `sessionStorage` matches FR-5 (session only). `localStorage` would persist across sessions. | Human answer: "browser_session"; FR-5 |
| Menu data | Static JSON file bundled with the app | API endpoint; database | Chosen by the human. No backend exists. | Human answer: "static_file" |
| Testing | Unit tests for CartModel and MenuRepository; end-to-end browser tests for the UI flows | Unit tests only | Chosen by the human. E2E tests cover the UI flows. The 500 ms timing check was withdrawn (D9). | Human answer: "unit_and_e2e" |
| Build tooling, unit tests, and E2E tests | Vite (build and dev server); Vitest (unit tests); Playwright (end-to-end browser tests) | Jest with Create React App; Cypress for E2E | Chosen by the architect because you asked for the best fit. Vite is the current default for new React and TypeScript apps. Vitest shares Vite's config and handles TypeScript without extra setup. Playwright is a widely used E2E tool with a first-party Node test runner. Installed (see `package.json` and `docs/APP.md`). | Human request: "choose what works best"; architect's judgement, not repository evidence |

## 4. Data flow
1. On load, `MenuRepository` reads the bundled menu JSON (section 5) and validates it.
2. `App state hook` reads the saved cart from `CartStorage`. If none exists, it starts with an empty cart.
3. `MenuView` renders the menu items with `PriceFormatter`.
4. The customer clicks **Add to cart**. `MenuView` calls the hook's `addItem`.
5. The hook calls `CartModel.addItem`. `CartModel` checks the quantity limit (FR-6) and the item's availability (FR-7), then returns a new cart or an error.
6. On success, the hook saves the cart through `CartStorage` and re-renders `CartView`.
7. `CartView` shows the lines, quantities, and total computed by `CartModel` (FR-3). With no lines, it shows the empty-cart message and INR 0.00 (FR-9).
8. Quantity changes (+/-) follow the same path through `CartModel.increase` and `CartModel.decrease`.

Data stores: the bundled menu JSON (read-only) and `sessionStorage` key `cart` (read and write, cleared when the tab closes). No network calls.

## 5. Interfaces and contracts
| Interface | Caller | Provider | Input | Output | Errors |
|---|---|---|---|---|---|
| `loadMenu()` | App startup | MenuRepository | Bundled JSON file | `Menu` with `restaurantName`, `items[]` (each: `id`, `name`, `priceMinor` integer paise, `available` boolean) | Malformed JSON, missing fields, or duplicate item `id` values: the view shows "Menu is currently unavailable. Please try again later." Zero items: returns an empty menu, so the view shows "Not Available Now" (FR-8). |
| `addItem(cart, item)` | Hook from MenuView | CartModel | Cart, menu item | New cart with the line's price snapshot set when first added | `ITEM_UNAVAILABLE` if `available` is false. `LIMIT_REACHED` at quantity 3 (FR-6): the cart is returned unchanged with no message, per Q12. |
| `increase(cart, itemId)` | Hook from CartView | CartModel | Cart, item id | New cart | `LIMIT_REACHED` at quantity 3 (silent cap, unchanged cart). |
| `decrease(cart, itemId)` | Hook from CartView | CartModel | Cart, item id | New cart | At quantity 1, the line is removed (FR-10, decision D6). |
| `total(cart)` | CartView | CartModel | Cart | Integer paise | None. Sum of `priceMinor` x quantity across lines. |
| `save(cart)` / `load()` | Hook | CartStorage | Cart | Void / Cart | Storage unavailable: falls back to in-memory cart for the session (assumption A3). On load, each line is checked (`id` matches a menu item, quantity is an integer from 1 to 3, price snapshot is a non-negative integer). Invalid lines are dropped one at a time. If the stored value is not valid JSON or not an array, the whole cart is dropped and the cart starts empty. |
| `format(paise)` | Views | PriceFormatter | Integer paise | Text `INR x.xx` | None. |

Money is stored as integer paise to avoid rounding errors. The displayed `INR x.xx` value is derived only at display time (FR-1, FR-3).

## 6. Configuration and environment
| Name | Purpose | Default | Required |
|---|---|---|---|
| Menu file path | Location of the bundled menu JSON | `src/data/menu.json` | Yes |
| Max quantity per line | FR-6 limit | 3 | Yes |
| Cart storage key | Key name in `sessionStorage` | `cart` | Yes |
| Currency code | Currency for display | `INR` | Yes |

No secrets, environment variables, or network endpoints are needed.

## 7. Decisions
| # | Decision | Alternatives | Reason |
|---|---|---|---|
| AD1 | Client-only app; no backend | Node, Python, or .NET API | Human choice; requirements need no server state. |
| AD2 | Cart rules live in a pure TypeScript module, separate from React | Rules inside React components | Makes FR-2 to FR-10 unit-testable and keeps the UI thin. |
| AD3 | Store money as integer paise; format only for display | Floating-point rupees | Avoids rounding errors in the total (FR-3). |
| AD4 | Cart stored in `sessionStorage` | `localStorage`; server session | Matches FR-5 (session only). |
| AD5 | Silent cap at 3, with no error message | Error message at the limit | Human choice (Q12); noted as risk R1 in requirements.md. |
| AD6 | Decrease at quantity 1 removes the line | Disable at 1; separate remove control | Human choice (decision D6). |
| AD7 | Unavailable items shown disabled | Hidden | Human choice (Q6). |
| AD8 | Vite, Vitest, and Playwright for build and tests | Jest with CRA; Cypress | Best fit for a Vite React TypeScript app; chosen by the architect at the human's request. Confirmed by Kishore-K_epam, 2026-11-20. |
| AD9 | Menu read failure shows "Menu is currently unavailable. Please try again later." | "You appear to be offline." (misleading, since the menu is bundled); retry button | Human choice (design review F5, 2026-11-20). |
| AD10 | One restaurant per app and menu file. The FR-4 cross-restaurant clear-cart prompt is removed from scope. | Several restaurants with a list-based menu contract | Human choice (design review F1, 2026-11-20). `requirements.md` re-approved 2026-11-20 (D7). |
| AD11 | Each cart line stores a price snapshot when added, and totals use the snapshot. | Read the price from the menu each time | Avoids totals changing when the menu changes while a cart exists (design review F3). |
| AD12 | All-unavailable menus keep names and prices visible with Add to cart disabled, and show "Not Available Now" as the availability message. Zero-item menus show only "Not Available Now". | Hide the items; show only the message | Human decision D8 (2026-11-20). Resolves the FR-7 and FR-8 conflict (code-review F-04). |
| AD13 | No timing claim for NFR-1. The Playwright click-to-assert timing is removed. | Keep the 500 ms Playwright timing | Human decision D9 (2026-11-20). A test-runner duration is not an application measurement (code-review F-02). |

## 8. Risks and assumptions
| ID | Risk or assumption | Impact | Mitigation |
|---|---|---|---|
| A1 | The menu JSON contains one restaurant, with `restaurantId` set. Confirmed by the human. | If the app must show several restaurants, the data contract changes. | None needed unless scope changes. |
| A2 | TypeScript is used with React. Confirmed by the human. | Low. | None needed. |
| A3 | If `sessionStorage` is unavailable, the cart works in memory for the page visit only. Confirmed by the human. | The cart is lost on refresh. | Document in `docs/APP.md`. |
| A4 | The failure message wording is confirmed as "Menu is currently unavailable. Please try again later." (design review F5, 2026-11-20). | None. | None needed. |
| A5 | Menu is one restaurant. FR-4 is removed from scope (AD10). | Re-approved in `requirements.md` on 2026-11-20 (D7). | None. |
| R1 | A silent cap at 3 gives no feedback (accepted, from requirements R1). | Customers may think the item was added. | Revisit after user testing. |
| R2 | Money stored in paise: prices in the menu file must be whole paise. | Bad data gives wrong totals. | MenuRepository validation rejects non-integer prices. |
| R3 | Vite, Vitest, and Playwright dependency versions may gain vulnerabilities over time. | Known vulnerable versions could be installed or kept. | Run `npm audit` after any install or upgrade (DD4). The result from the 2026-11-20 run is in `docs/APP.md`. |

## 9. Open questions
- FR-4 removal is recorded in `requirements.md` (D7). Architecture was approved by Kishore-K_epam on 2026-11-20.
- Confirm before implementation: the accessibility approach (section 2). The NFR-1 measurement method is withdrawn (D9); Q14 is open only if a timing requirement is reinstated.

## 10. Known limitations
- The bundled menu is `src/data/menu.json`. The repository contains no other menu source.
- Not Found: a valid NFR-1 measurement method (Q14). No timing claim is made (D9, AD13).
- Not Found: accessibility testing tools. NFR-2 covers basic keyboard and screen-reader labels only.
- Vite, Vitest, and Playwright are installed (`package.json`). An audit was run on 2026-11-20 (DD4); its result is recorded in `docs/APP.md` for that run only.

## 11. Affected documentation
- `docs/APP.md`: application setup, run, test commands, menu file, session-only cart, and A3 fallback. The root `readme.md` is not changed (D10).
- `requirements.md`: amended 2026-11-20 for D7 (FR-4 removed), D8, and D9. Its open questions and limitations are updated to match.
- This document (`architecture.md`): update it when decisions change.

## 12. Reviewer checklist
- [x] Every requirement ID maps to at least one component (FR-1 to FR-10 and NFR-1 to NFR-2 in section 2).
- [x] Each technology choice has a reason and evidence.
- [x] Interfaces list error cases.
- [x] Risks have mitigations or owners.
- [x] Assumptions are marked and listed.
- [x] Human has approved this document (Kishore-K_epam, 2026-11-20).
