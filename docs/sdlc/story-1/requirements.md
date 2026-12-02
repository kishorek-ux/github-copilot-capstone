# Requirements: Add a menu item to the cart

- **Story source:** Proposed story (user-supplied, not from JIRA or Confluence)
- **Status:** Approved
- **Approved by / date:** Kishore-K_epam, 2026-11-20 (FR-10 and decrease-at-one confirmed in chat on 2026-11-20; FR-4 removed and re-approved in chat on 2026-11-20, design review DD1)
- **Amended by / date:** Kishore-K_epam, 2026-11-20 (decisions D8 and D9; FR-8, NFR-1, Q10, Q13, Q14, R2, section 10)

## 1. User story
**As a customer,** I want to add a food item from a restaurant's menu to my cart, **so that** I can see what I plan to order and its total cost.

**Acceptance criteria**
- The customer can view a menu item's name and price.
- Selecting **Add to cart** adds that item to the cart.
- The cart displays the item and the updated total.
- The cart total equals the sum of the item prices and quantities.
- If the menu has no items, the app displays a helpful empty-menu message.

## 2. Clarifying questions and answers
| # | Question | Answer (human) | Status |
|---|---|---|---|
| Q1 | How is quantity handled? | Each Add to cart click adds 1; the customer can increase or decrease quantity in the cart | Answered |
| Q1a | In-cart quantity editing in scope? | Yes, increase and decrease (confirmed after the summary) | Answered |
| Q2 | Adding the same item twice? | Merge into one line and increase the quantity | Answered |
| Q3 | Cart scope? | One restaurant only. The clear-cart prompt for another restaurant was removed (FR-4, D7). | Superseded by D7 |
| Q4 | Cart persistence? | Current browser session only | Answered |
| Q5 | Price and currency? | INR, shown with 2 decimal places | Answered |
| Q6 | Unavailable items? | Shown on the menu with Add to cart disabled | Answered |
| Q7 | Empty-menu message? | "Not Available Now" | Answered |
| Q8 | Empty cart? | Show a message with a total of INR 0.00 | Answered |
| Q9 | Quantity limit? | 3 per line | Answered |
| Q10 | Performance target? | 500 ms for Add to cart and the total update | Superseded by D9 (the 500 ms claim is withdrawn) |
| Q11 | Accessibility? | Basic keyboard operation and screen-reader labels (not WCAG AA) | Answered |
| Q12 | Behaviour at the quantity limit? | Silent cap at 3 | Answered |
| Q13 | Are all items unavailable treated as empty? | Yes, show the same message. Amended by D8: names and prices stay visible with Add to cart disabled, and "Not Available Now" is shown as the availability message. | Answered (amended by D8) |
| Q14 | What is a valid measurement method for the add-to-cart and total update time? | Not answered. Needed only if a timing requirement is reinstated. | Open |

## 3. Functional requirements
| ID | Requirement | Source (story line or answer #) | Acceptance criterion |
|---|---|---|---|
| FR-1 | Show each menu item's name and price in INR with 2 decimal places (for example "INR 120.00"). | Story AC1; Q5 | A menu item shows its name and price in the format INR x.xx. |
| FR-2 | Each Add to cart click adds one unit. If the item is already in the cart, merge into one line and increase its quantity. | Story AC2; Q1, Q2 | Clicking Add to cart once adds the item with quantity 1. A second click on the same item results in one line with quantity 2. |
| FR-3 | The cart shows each line item, its quantity, and the cart total. The total equals the sum of price x quantity across all lines. | Story AC3, AC4 | For items A (INR 100.00 x 2) and B (INR 50.00 x 1), the cart total is INR 250.00. |
| FR-4 | Removed from scope on 2026-11-20 (design review DD1). The app shows one restaurant only, so no cross-restaurant clear-cart prompt is needed. The ID is kept so other IDs do not shift. | Q3; DD1 | Not applicable. |
| FR-5 | The cart lasts for the current browser session only. | Q4 | After the session ends, the cart is empty. |
| FR-6 | Each line allows a maximum quantity of 3. At 3, further increases are silently capped. | Q9, Q12 | Adding the same item a fourth time leaves the quantity at 3 and the total unchanged, with no error message. |
| FR-7 | Unavailable items appear on the menu with Add to cart disabled. | Q6 | An unavailable item shows its name and price, and its Add to cart control cannot be activated. |
| FR-8 | If the menu has no items, show the message "Not Available Now". If items exist but all are unavailable, keep each item's name and price visible with Add to cart disabled, and show "Not Available Now" as the availability message. | Story AC5; Q7, Q13; D8 | With zero items, the menu area shows exactly "Not Available Now". With items that are all unavailable, each name and price is shown, every Add to cart control is disabled, and "Not Available Now" is shown. |
| FR-9 | An empty cart shows a message and a total of INR 0.00. | Q8 | With no items in the cart, the cart shows an empty-cart message and a total of INR 0.00. |
| FR-10 | The customer can increase or decrease a line's quantity in the cart by 1 per click, within the limit in FR-6. Decreasing a line at quantity 1 removes the line from the cart. The total updates after each change. | Q1, Q1a, decrease-at-one answer | Increasing an item from 1 to 2 raises the total by one unit price. Decreasing it back to 1 lowers the total by one unit price. Decreasing at 1 removes the line and lowers the total by its price. Quantity stays between 1 and 3 while the line exists. |

## 4. Non-functional requirements
| ID | Category | Requirement | Measure |
|---|---|---|---|
| NFR-1 | Performance | No timing target is set. The 500 ms click-to-update claim (Q10) is withdrawn (D9). | Not Found: no valid measurement method is agreed (Q14). No timing claim is made. |
| NFR-2 | Accessibility | Menu and cart are usable by keyboard and screen reader, with basic labels. | Add to cart and quantity controls are reachable by keyboard and have accessible names. WCAG AA is not required (Q11). |

## 5. Decisions
| # | Decision | Reason | Decided by / date |
|---|---|---|---|
| D1 | Quantity is set by one Add to cart click per unit, and can be increased or decreased in the cart. | Matches Q1, Q1a, and the price x quantity criterion. | Kishore-K_epam / 2026-11-20 |
| D2 | Same-item adds merge into one line. | Q2. | Kishore-K_epam / 2026-11-20 |
| D3 | One restaurant per app (see D7 for the cross-restaurant prompt). | Q3. | Kishore-K_epam / 2026-11-20 |
| D4 | Session-only cart. | Q4. | Kishore-K_epam / 2026-11-20 |
| D5 | Silent cap at quantity 3. | Q12 chosen by user. | Kishore-K_epam / 2026-11-20 |
| D6 | Decrease by 1 per click; decrease at quantity 1 removes the line. | Confirmed in chat. | Kishore-K_epam / 2026-11-20 |
| D7 | Remove FR-4 (cross-restaurant prompt). The app shows one restaurant. | Design review F1 (DD1); confirmed in chat ("yes"). | Kishore-K_epam / 2026-11-20 |
| D8 | An empty menu shows "Not Available Now". If items exist but all are unavailable, names and prices stay visible, Add to cart is disabled, and "Not Available Now" is shown as the availability message. Replaces the all-unavailable wording in FR-8 and Q13. | Code-review findings F-03 and F-04: AC5 says "helpful" while FR-8 says "exactly", and FR-7 conflicts with FR-8 for all-unavailable menus. | Kishore-K_epam / 2026-11-20 |
| D9 | The 500 ms click-to-assert performance claim (Q10, NFR-1) is removed. A Playwright duration includes test and browser overhead, so it is not an application measurement. No replacement timing claim until a valid method is agreed (Q14). | Code-review finding F-02. | Kishore-K_epam / 2026-11-20 |
| D10 | Application documentation is `docs/APP.md`. The root `readme.md` is not overwritten. | Root `readme.md` holds the capstone brief; on Windows, `README.md` and `readme.md` are the same file. | Kishore-K_epam / 2026-11-20 |

## 6. Risks and assumptions
| ID | Risk or assumption | Impact | Mitigation or next step |
|---|---|---|---|
| R1 | A silent cap at 3 gives the customer no feedback when they try to add more. | Customers may think the item was added or that the app is broken. | Accepted as chosen in Q12. Revisit if user testing shows confusion. |
| R2 | "Not Available Now" is also shown when every item is unavailable, next to visible but disabled items. | The message may not explain why the menu is empty. | Accepted as chosen in Q13 and amended by D8. |
| R3 | Price format assumes INR with 2 decimal places. | Wrong format for other currencies or rounding rules. | Confirmed in Q5. |
| R4 | The story is a proposed test story, not an external export. | Not traceable to a JIRA or Confluence key. | Link a real story key when available. |

## 7. Open questions
- Q14 (non-blocking): a valid measurement method is needed only if a timing requirement is reinstated.

## 8. Out of scope
- Cart persistence beyond the browser session (for example, saved to an account).
- Carts holding items from multiple restaurants.
- Checkout, payment, and order placement.

## 9. Known limitations
- Not Found: the story's source system and key (JIRA or Confluence).
- Not Found: how the app behaves when a menu fails to load. The story does not specify it. The failure message is set by `architecture.md` AD9 (design review F5 and DD2).
- Not Found: a valid NFR-1 measurement method (Q14). No timing claim is made.

## 10. Affected documentation
- Application documentation is `docs/APP.md`. The root `readme.md` is not used for the app (D10, decided by Kishore-K_epam, 2026-11-20).

## 11. Reviewer checklist
- [x] Every requirement has an ID and an acceptance criterion.
- [x] Every requirement traces to the story or a recorded answer.
- [x] No requirement was invented. Missing information is marked `Not Found`.
- [x] All blocking questions are answered.
- [x] Human has approved this document.
