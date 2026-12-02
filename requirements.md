# Requirements: MealMap — Food Delivery Simulation App (full product, Phases 1–6)

- **Story source:** Product brief "MealMap — Food Delivery Simulation App" (pasted text, provided by Kishore-K_epam, 2026-11-20)
- **Status:** Approved
- **Approved by / date:** Kishore-K_epam, 2026-11-20
- **Amendment approved by / date:** Kishore-K_epam, 2026-11-20 (demo entry, profile, simulated payment, checkout charges, profile city/cart behavior, and reorder behavior)
- **Development launch amendment approved by / date:** Kishore-K_epam, 2026-11-26 (NFR-11)
- **Restaurant favorites amendment approved by / date:** Kishore-K_epam, 2026-11-26 (FR-38).
- **Menu price sorting amendment approved by / date:** Kishore-K_epam, 2026-11-29 (FR-39).

> **Scope of this document:** One SDLC cycle covers the whole product — all 6 phases of the brief — in a single `requirements.md` (Decision D2). MealMap is re-implemented from scratch; the previous cart-story implementation is missing from disk and is treated as gone. The archived SDLC artifacts at `docs/sdlc/story-1/` are historical reference only and are not modified (Decision D1).

## 1. User story

MealMap is an attractive, friendly, interactive food-delivery **simulation** for a capstone project and personal learning. Users enter with a fictional demo display name, choose a location, discover restaurants, browse and filter food, manage a cart, select a simulated payment outcome, and review or reorder demo orders.

It is **not** a production service: fictional sample data only; no real restaurants, users, delivery services, authentication providers, payment services, or external APIs.

**User journey (from the brief):**
1. A visitor opens the app and sees a welcome/home screen with MealMap branding and a clearly labeled Continue as demo action.
2. The visitor enters a fictional display name; a valid name continues to location selection.
3. The user chooses a delivery location.
4. The user browses restaurants for that location.
5. The user searches, filters, or sorts restaurants and food.
6. The user opens a restaurant and browses its menu.
7. The user adds food to a cart and adjusts quantities.
8. The user reviews the order and completes a simulated payment.
9. The user sees an order confirmation and can find the order in history.
10. The user can view a profile, give feedback, like or dislike items, share restaurants or items, and reorder a previous demo order.

**Intended stack (verify against the repository; do not add dependencies without approval):** React + TypeScript, Vite, CSS, local JSON sample data, browser storage for demo state, Vitest + React Testing Library, Playwright.

## 2. Clarifying questions and answers

The brief listed six blocking questions. All were answered by Kishore-K_epam on 2026-11-20. Additional interaction questions raised during analysis are listed with their resolution or carried to §7.

| # | Question | Answer (human) | Status |
|---|---|---|---|
| Q1 | Which 10 sample locations? | Real South-Indian city names chosen by the human (restaurants/menus stay fictional): Chennai (TN), Bengaluru (KA), Hyderabad (TS), Kochi (KL), Thiruvananthapuram (KL), Coimbatore (TN), Madurai (TN), Mysuru (KA), Visakhapatnam (AP), Vijayawada (AP). | Answered |
| Q2 | Does "maximum 6 items" mean per food item or per cart? | Maximum **6 per food item**; Add/increase controls are **disabled** at the limit. (Supersedes the archived story's silent cap of 3.) | Answered |
| Q3 | Is "Available to order tomorrow" informational or schedulable? | **Schedulable** — the user can schedule that item for tomorrow; the selected non-calendar label **"Available tomorrow"** appears in cart/checkout review. No calendar date, timezone, or locale is calculated; the label is display-only and does not imply fulfillment. | Answered |
| Q4 | One restaurant per cart with a clear-cart prompt on switching? | **No** — the cart supports **multiple restaurants at once**; no clear-cart switch prompt. (Overrides the brief's one-restaurant preference.) | Answered |
| Q5 | Persist demo state across browser sessions, or reset per session? | **Reset each session** — `sessionStorage` (not `localStorage`) for cart, profile, likes, feedback, and order history. All demo state is lost when the browser session ends; no user accounts are created. | Answered |
| Q6 | What images should be provided first? | Human will provide the homepage/hero image, restaurant card images, menu item images, and logo/favicon **first**. Placeholders are **not** allowed; image-dependent implementation pauses until assets are delivered. A checklist (image, usage location, recommended dimensions/format) must be presented before each image-dependent phase. | Answered |
| Q7 | How is the simulated payment outcome selected? | The user chooses a clearly labeled simulated **Success** or **Failure** outcome. No real payment information is collected or processed. | Answered by amendment |
| Q8 | What does simulated entry require? | A fictional display name only. Trim whitespace, reject blank input with a helpful message, create no account, and continue to location selection after valid input. No real email, phone, password, or other personal information. | Answered by amendment |
| Q9 | What does the feedback form capture? | 1–5 stars plus an optional comment, **per food item**. | Answered |
| Q10 | How is popularity represented? | Tier labels (e.g., Popular / Regular) in sample data with a defined sort order — no numeric score, no implied real sales data. | Answered |
| Q11 | What is the search scope? | One **location-wide** search covering both restaurants and food items. | Answered |
| Q12 | What is the accessibility target? | **WCAG 2.1 AA.** | Answered |
| Q13 | With a multi-restaurant cart, how does "Not delivering right now" block checkout? | Items from non-delivering restaurants are flagged and excluded; items from delivering restaurants may still be checked out. Block checkout only when no eligible items remain. | Answered |
| Q14 | Does one multi-restaurant checkout produce one order or one per restaurant in history? | One combined order covering all restaurants. | Answered |
| Q15 | How many restaurants and menu items, and may menus be shared? | Exactly 10 uniquely named restaurants per location (100 total); the same selected 15-item menu is reused across all restaurants. The human supplied the names/items and authorized fictional sample-data details to be assigned. | Answered |
| Q16 | Should popularity tiers also apply to restaurants? | Yes; restaurants and menu items have Popular/Regular tiers. Restaurant sorting uses popularity; price sorting applies to menu items. | Answered |
| Q17 | Should checkout request a delivery address? | Yes. Before simulated payment, collect fictional house/building and street/locality values only; derive city from the selected sample location, associate the fictional address with the order in session storage, and never request or transmit a real address. | Answered |
| Q18 | What checkout charges apply? | Item subtotal is the eligible item price × quantity sum. Apply one delivery fee of 1% and one tax of 2.5% to that combined eligible subtotal, rounding each charge half-up to the nearest paise. Add both to the subtotal; no tips or other charges. | Answered by amendment |

### Approved sample catalog

The 100 fictional restaurant names are assigned in the order supplied, 10 per location:

| Location | Restaurants |
|---|---|
| Chennai | Amma Kitchen; Idli House; Dosa Corner; Andhra Ruchulu; Tiffin Town; Udupi Treats; Madras Meals; Sambar Spot; Filter Coffee House; Banana Leaf |
| Bengaluru | Ruchi Tiffins; Annam Kitchen; South Feast; Chutney House; Masala Dosa Hub; Telugu Thali; Pongal Point; Spice Route; Chennai Cafe; Ooru Kitchen |
| Hyderabad | Rayalaseema Ruchulu; Mysore Meals; Kerala Kitchen; Tamil Taste; Coastal Flavours; Andhra Aroma; Tiffin Express; Ghee Roast Cafe; Millet Meals; Hot Idli |
| Kochi | Village Kitchen; Namma Ooru; Karnataka Cafe; Spicy Chettinad; Royal Andhra; Curry Leaves; Swaad South; Tasty Tiffins; Rice & Spice; Breakfast Bay |
| Thiruvananthapuram | Pesarattu Point; Rasam Restaurant; Avakaya Kitchen; Biryani Brothers; Chicken Curry House; Royal Biryani; Pepper Chicken Hub; Gongura Kitchen; Puliogare Point; Spicy Village |
| Coimbatore | Spice Leaf; Royal Dosa; South Spice; Curry Pot; Rice Bowl; Masala Street; Andhra Kitchen; Coconut Cafe; Ruchi Restaurant; Spice Garden |
| Madurai | Tasty Thali; Village Meals; Nellore Spice; Tirupati Tiffins; Coastal Kitchen; Royal Rasoi; Food Junction; Curry House; Spicy Andhra; Idli Junction |
| Mysuru | Dosa Express; Village Spice; Annam Cafe; Sambar House; Food Street; Southern Bites; Curry Corner; Spice Bowl; Traditional Taste; Nellore Kitchen |
| Visakhapatnam | Madurai Meals; Guntur Spice; Kurnool Kitchen; Kanchi Kitchen; Temple Town Tiffins; Udupi Palace; Coconut Leaf; South Village; Spice Square; Ragi House |
| Vijayawada | Ghee Pot; Masala Meals; Traditional Kitchen; Tasty Andhra; Sambar Junction; Ooru Tiffins; South Indian Cafe; Annam Bhojanam; Ruchi Palace; Ruchi Suchi |

Every restaurant uses the same 15-item menu: Masala Dosa, Plain Dosa, Idli, Medu Vada, Pesarattu, Pongal, Upma, Sambar Rice, Curd Rice, Chicken Biryani, Chicken Curry, Paneer Butter Masala, Veg Thali, Filter Coffee, and Gulab Jamun. Fictional descriptions, INR prices, dietary classifications, Popular/Regular tiers, availability, restaurant cuisine, and delivery status are sample data; the restaurant catalog must include all four requested cuisines and both delivery states.

## 3. Functional requirements

Requirements are grouped by the brief's six phases. "Source" cites the brief section and/or the answered question (Q-n) / decision (D-n).

### Phase 1 — Welcome, simulated access, and locations

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-1 | The app shows a welcome/home screen with MealMap branding (logo, hero image) and a clearly labeled **Continue as demo** action; it does not offer sign-in. | Brief Phase 1; journey step 1; Q6; Q8/D9 amendment | The home screen shows the branding and Continue as demo action reachable by mouse and keyboard; no sign-in action is present. |
| FR-2 | Simulated entry requires only a fictional/demo display name. Trim whitespace; if blank, do not continue and show a helpful message. Do not create an account or request/store real email, phone, password, or other personal information. A valid name continues to location selection. | Brief Phase 1; Q8/D9 amendment | Whitespace-only input is rejected with a helpful message; a non-blank trimmed display name continues to location selection; no account or credential is created or stored. |
| FR-3 | The app does not create user accounts or provide sign-in; the display name is only a session identifier. | Q8/D9 amendment | No account creation or sign-in flow is available; the display name is used only for the current demo session. |
| FR-4 | The UI tells users that demo state exists only for the current browser session and is lost when it ends; the user must enter a demo display name again in a new session. | Q5/D6; Q8/D9 amendment | A visible notice explains the session-only behavior; a fresh session has no previous profile or demo state and begins at name entry. |
| FR-5 | After entering, the user must choose a delivery location before restaurant browsing. Exactly **10 sample locations** are offered: Chennai, Bengaluru, Hyderabad, Kochi, Thiruvananthapuram, Coimbatore, Madurai, Mysuru, Visakhapatnam, Vijayawada. | Brief Phase 1; journey step 3; Q1/D3 | The location chooser lists exactly these 10 cities; restaurant browsing is not reachable until a location is chosen; the chosen location governs which restaurants are shown. |
| FR-6 | All catalog data (locations, restaurants, menus) is fictional sample data stored in local JSON within the repository. Restaurants and menus are fictional even though the city names are real. | Brief: tech preferences, safety limits; Q1/D3 | No network calls load catalog data; all restaurant and menu names are fictional; data files live in the repo as local JSON. |

### Phase 2 — Restaurants, menus, images, search, and filters

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-7 | Each location shows exactly **10 uniquely named sample restaurants**; each restaurant has a name, cuisine, delivery status, and image. | Brief Phase 2; Q15 | Selecting any location shows its 10 assigned restaurants, each rendering name, cuisine, delivery status, and its provided image; no restaurant name is duplicated. |
| FR-8 | The restaurant catalog includes a mix of North Indian, South Indian, Chinese, and Arabian cuisines. | Brief Phase 2 | Across the catalog, at least one restaurant of each of the four cuisines exists, and cuisine labels render on restaurant cards. |
| FR-9 | Each restaurant uses the same 15-item menu: Masala Dosa, Plain Dosa, Idli, Medu Vada, Pesarattu, Pongal, Upma, Sambar Rice, Curd Rice, Chicken Biryani, Chicken Curry, Paneer Butter Masala, Veg Thali, Filter Coffee, and Gulab Jamun. Each item has a name, description, INR price (₹), veg/non-veg classification, popularity tier label, availability, and image. | Brief Phase 2; Q10/D11; Q15 | Every restaurant renders the 15 menu items with all listed fields; prices display in INR; veg/non-veg is visually distinguishable (not by colour alone, per NFR-1); sample data includes both dietary classifications and both availability states. |
| FR-10 | Restaurant and menu-item popularity is represented only by tier labels defined in sample data (Popular / Regular) with a defined sort order. No numeric score is shown and no real sales data is implied. | Brief Phase 2; Q10/D11; Q16 | Restaurants and menu items display their tier label; no numeric popularity value appears anywhere; sorting by popularity follows the defined tier order deterministically. |
| FR-11 | One **location-wide search** covers both restaurants and food items for the selected location, with results clearly distinguishing restaurant matches from food-item matches. | Brief Phase 2; journey step 5; Q11/D12 | Typing a query returns matching restaurants and matching food items for the current location only; each result is labelled by type; a no-results query shows an empty state (FR-14). |
| FR-12 | Users can **filter** food items by vegetarian / non-vegetarian. | Brief Phase 2 | Applying the veg filter shows only veg items; applying non-veg shows only non-veg items; clearing the filter restores all items. |
| FR-13 | Users can **sort** restaurants by popularity tier and menu items by popularity tier or price, with price both low-to-high and high-to-low. | Brief Phase 2; Q10/D11; Q16 | Restaurant and menu-item popularity sorts follow the defined tier order deterministically; menu-item price sorts are verifiably ascending/descending; the active sort is visibly indicated. |
| FR-14 | The app shows useful **empty, loading, and error** states for restaurant lists, menus, search results, and other data-driven views. | Brief Phase 2 | An empty result set shows a friendly explanatory message (not a blank page); loading shows a non-blocking indicator; a data error shows an explanatory, recoverable message. |
| FR-15 | **Images:** all images are human-provided assets stored in a local assets folder and associated with the correct restaurant/item. No downloads, external URLs, generated images, or placeholders. Before each image-dependent phase, a checklist (image needed, usage location, recommended dimensions/format) is presented, and image-dependent implementation pauses until assets are delivered. First batch: homepage/hero, restaurant card images, menu item images, logo/favicon. | Brief: image assets section; Q6/D7 | No external image URL or generated/placeholder image appears in the app; each image-dependent phase is preceded by a delivered checklist; implementation of image-dependent UI does not proceed until the human supplies the assets. |
| FR-16 | A missing or failed image shows a graceful fallback; informative images have appropriate alternative text, and decorative images are marked as such (empty `alt`/hidden from assistive tech). | Brief: image assets section | Breaking an image path shows the fallback without layout breakage; informative images expose meaningful alt text; decorative images are ignored by screen readers. |

#### Approved amendment — restaurant menu price sorting (EPMCDMETST-74137)

The Jira description and acceptance criteria were read through the Atlassian extension; no comments were displayed, and linked details were not verified. On 2026-11-29, the human approved the placement, initial order, and filter interaction below. This clarifies FR-13 without replacing its popularity-sort and active-sort indication requirements. Architecture and implementation remain subject to their own approval gates.

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-39 | Inside each restaurant's menu, place a sorting control after the restaurant name. Offer Price: Low to High and Price: High to Low; retain the existing order until a price sort is chosen. Apply sorting to the currently filtered results without resetting filters. | EPMCDMETST-74137 description and acceptance criteria; human clarifications, 2026-11-29 | The control appears after the restaurant name. Choosing low-to-high or high-to-low immediately displays the filtered food items in ascending or descending price order, respectively, without resetting filters. Before a price sort is chosen, the existing order remains. |

The human also selected shared sort state across restaurant menus and global food results on 2026-11-29.

This amendment adds no requirements for persistence, missing or invalid prices, currency handling, or equal-price tie-breaking; these are out of scope for the ticket unless clarified. Existing requirements remain unchanged.

### Phase 3 — Availability and cart

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-17 | Available items can be added to the cart from the menu. | Brief Phase 3 | Clicking Add on an available item places it in the cart with quantity 1 and updates the cart total. |
| FR-18 | Unavailable items remain visible, show **"Available to order tomorrow"**, and can be **scheduled for tomorrow**: the user can add them to the cart as a scheduled item. The cart and checkout review display the selected non-calendar label **"Available tomorrow"** for the scheduled item. This label is display-only: no calendar date, timezone, or locale is calculated, and it does not imply fulfillment. | Brief Phase 3; Q3/D4; T10 user-selected display-label decision | An unavailable item displays the availability message and a schedule action; scheduling adds it to the cart tagged with **"Available tomorrow"**; the label is visible in the cart and checkout review. No calendar date, timezone, or locale is calculated, and the label does not promise fulfillment. Scheduled items remain demo metadata for the session only. |
| FR-19 | A restaurant that is not accepting orders shows **"Not delivering right now"** on its card and menu. | Brief Phase 3 | Restaurants flagged as not delivering in sample data display the message wherever the restaurant appears. |
| FR-20 | Cart items show quantity controls (increase/decrease/remove). An item **not** in the cart shows no decrease control. | Brief Phase 3 | Menu items not in the cart show only Add; once added, increase/decrease controls appear; decrease at quantity 1 removes the item (or an explicit remove control exists). |
| FR-21 | Increase/decrease updates line totals and the cart total correctly. | Brief Phase 3 | After any quantity change, the line total equals price × quantity and the cart total equals the sum of line totals, displayed in INR. |
| FR-22 | Maximum quantity is **6 per food item**. Add/increase controls are **disabled** (not hidden, not silently ignored) when an item reaches 6. | Brief Phase 3; Q2/D5 | At quantity 6, the increase/Add control is rendered disabled and inoperable by mouse and keyboard; decreasing below 6 re-enables it. |
| FR-23 | The cart supports items from **multiple restaurants at once**, grouped by restaurant in the cart view; there is **no** clear-cart prompt when adding from a different restaurant in the same active city. Checkout is permitted only for items in the active sample city, from restaurants currently delivering, and currently orderable or explicitly scheduled under FR-18. Items from non-delivering restaurants remain visibly blocked and excluded from checkout. A cross-city item is never eligible for checkout. | Q4/D13; Q13; D21 | Multiple current-city restaurants remain grouped without a prompt. Non-delivering items remain in the cart and are excluded. Checkout cannot submit cross-city, non-delivering, or otherwise non-orderable lines; at least one eligible current-city line is required. |
| FR-24 | The cart shows a clear **empty-cart state**, and invalid or missing `sessionStorage` data is handled safely (treated as an empty/fresh state, never a crash). | Brief Phase 3; Q5/D6 | An empty cart shows a friendly message and a path back to browsing; manually corrupting or deleting the storage key then reloading yields a working app with an empty cart and no console crash. |

### Phase 4 — Simulated checkout and order history

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-25 | Before simulated payment, checkout requires fictional demo house/building and street/locality values; the city is the currently active sample city. Keep the two address fields in page memory during checkout only; do not persist them separately in browser storage. Save them only with a successful session order. An applied city change clears the address fields, while a canceled city change leaves them unchanged. Never allow checkout with address fields associated with a different active city. Clearly warn users not to enter a real address. Show eligible items, item subtotal, delivery fee, tax, and final total as separate INR lines. Item subtotal is the sum of eligible item price × quantity; apply one 1% delivery fee and one 2.5% tax to the combined eligible subtotal; round each charge independently half-up to the nearest paise. No tips or other charges apply. | Brief Phase 4; Q3/D4; Q17; Q18; D21 | Checkout requires both fictional address fields to be non-empty before payment and blocks an address whose city differs from the active sample city. The checkout review displays eligible current-city items, scheduled-item labels, subtotal, each fee/tax, and a final total equal to their sum; no other charge line is present. Address values are stored only with a successful order. |
| FR-26 | The user chooses a clearly labeled simulated payment outcome: **Success** or **Failure**. The app does not request, collect, or process real payment information. | Brief Phase 4; Q7/D8 amendment | Both outcome choices are clearly identified as simulated and deterministically produce their named outcome; no payment credentials or payment fields are requested and no network request occurs. |
| FR-27 | On simulated payment **failure**, show exactly: **"Payment failed. Your cart is unchanged. You can try again."** Do not create an order or clear any cart items. | Brief Phase 4; Q7/D8 amendment | Choosing Failure shows the exact message; the cart and quantities remain unchanged and no order is added to history. |
| FR-28 | On simulated payment **success**, create one combined demo order for eligible items, show confirmation, and clear the successfully ordered items from the cart. Items excluded under FR-23 because their restaurant is not delivering remain in the cart. Store the fictional address only with the session order. | Brief Phase 4; Q5/D6; Q14; Q17; Q18; FR-23 | Choosing Success creates one combined history entry with eligible items, restaurant groups, charges, total, and fictional address; confirmation is shown; ordered items are removed, blocked items remain, and the address is absent after the browser session ends. |
| FR-29 | Order history lives in `sessionStorage` only and is lost when the browser session ends; the history view states this. | Q5/D6 | The history view shows a session-only notice; after the session ends, history is empty. |

### Phase 5 — Profile and engagement

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-30 | The editable demo profile contains only display name, selected sample city, and optional dietary preference (vegetarian, non-vegetarian, or no preference). Store these profile fields in `sessionStorage`. Do not request real email, phone, password, or other personal information. When changing to another city while the cart contains items, ask for confirmation. On confirmation, clear the entire cart and in-memory address fields, update the selected city, and switch active browsing to the new city immediately. On cancellation, leave the profile city, active browsing city, cart, and address fields unchanged. If the cart is empty, apply the city change immediately and clear address fields. Never retain cart lines from a different active city. | Brief Phase 5; Q5/D6; Q8/D9 amendment; D21 | The profile exposes only the three specified fields; profile edits persist only for the current session. A city change with a non-empty cart requires confirmation; confirmation clears cart and address fields and switches discovery, while cancellation leaves all prior state unchanged. A change with an empty cart switches immediately and clears address fields. No cross-city cart line can be checked out. |
| FR-31 | Users can **like or dislike** individual food items, and change or clear that state at any time; state is per-session. | Brief Phase 5; Q5/D6 | Liking an item shows the liked state; switching to dislike or clearing works; the state survives in-session navigation and disappears after the session ends. |
| FR-32 | A **feedback form** per food item captures a 1–5 star rating and an optional comment, stored per-session. Feedback is fictional and local. | Brief Phase 5; Q9/D10; Q5/D6 | Submitting 1–5 stars (comment optional) stores and displays the feedback for that item during the session; a rating is required, a comment is not; no data leaves the browser. |
| FR-33 | Users can **share** a restaurant or food item via the Web Share API when available, with a copy-text/link fallback otherwise. | Brief Phase 5 | In a browser with Web Share, the share action invokes it with the item/restaurant details; without it, a copy action places shareable text on the clipboard and confirms. |
| FR-34 | Order history is viewable and supports **reorder**. Before reordering, the active city, current item availability, and restaurant delivery status are re-checked. Skip and explain saved lines whose restaurant is outside the active city, whose restaurant is not delivering, or whose item is unavailable; unavailable items are not scheduled during reorder. For each available item from a delivering restaurant in the active city, add only enough of the saved quantity to bring that same restaurant/offering cart line up to six. If the line is already six, skip and explain; if only some saved units fit, add the fitting units and report the omitted quantity. The same menu item from a different restaurant in the active city is a separate cart line with its own cap. Show a summary of additions, skips, and reductions before checkout; do not place an order automatically. | Brief Phase 5; Q3/D4; Q4/D13; D21; D22 | Reorder re-checks active city, availability, and delivery. Each ineligible saved line is skipped with its reason and unavailable items are never scheduled. Eligible units are added only up to the six-unit cap for that restaurant/offering line; an already-full line is skipped with an explanation, and any omitted quantity is reported. Same-named items from different restaurants have separate lines/caps. A pre-checkout summary shows additions, skips, and reductions, and reordering never places an order automatically. |

#### Approved amendment — restaurant favorites (EPMCDMETST-74138)

The Jira issue's description and acceptance criteria were observed in an open browser page; comments and linked details were not verified. On 2026-11-26, the human selected the restaurant list only, current browser session only, and an indicator without a favorites list or filter, and approved this amendment. The human also approved page-only fallback with a visible warning when session storage fails. Architecture and implementation remain subject to their own approval gates.

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-38 | On the restaurant list, provide a control to mark and unmark a restaurant as a favorite and clearly indicate both favorite and non-favorite states. Retain the state for the current browser session only, consistent with NFR-4. If session storage fails, keep favorites only while the page remains open and visibly warn about that limitation. Do not add a favorites list or filter. | EPMCDMETST-74138 description and acceptance criteria; human clarifications, 2026-11-26 | Activating the control marks the restaurant as a favorite; activating it again removes the favorite. Each state is visibly distinguishable. When session storage works, the state remains available during the browser session and is absent in a fresh session. When storage fails, favorites remain available while the page stays open and a visible warning explains the limitation. No favorites list or filter is added. |

### Phase 6 — UI quality, accessibility, and verification

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-35 | The interface is polished, modern, and friendly: clear navigation, consistent spacing, readable typography, and responsive layouts for mobile and desktop. | Brief Phase 6 | Key screens (home, restaurant list, menu, cart, checkout, history, profile) render usably at mobile (~375px) and desktop (~1280px) widths without horizontal scrolling or overlapping content. |
| FR-36 | Buttons are colourful and visually clear with hover, focus, pressed, disabled, and loading states as appropriate. | Brief Phase 6 | Interactive controls demonstrate distinct hover/focus/pressed/disabled (and where used, loading) styles; focus is visible via keyboard. |
| FR-37 | Subtle, purposeful animations accompany interactions such as navigation, adding to cart, and confirmations, without delaying actions or obscuring information. | Brief Phase 6 | Animations complete quickly, never block input, and are skipped entirely under reduced motion (NFR-2). |

## 4. Non-functional requirements

| ID | Category | Requirement | Measure |
|---|---|---|---|
| NFR-1 | Accessibility | The app meets **WCAG 2.1 AA**: full keyboard navigation, visible focus, accessible names/labels, sufficient contrast, and status messages (e.g., veg/non-veg, availability, cart updates, payment outcomes) that do not rely on colour alone. | Automated accessibility checks (e.g., in Playwright/RTL test runs) report no AA violations on key screens; keyboard-only completion of the full journey (demo-name entry → order → history) is verified by test. |
| NFR-2 | Accessibility / motion | The app respects the user's `prefers-reduced-motion` preference: non-essential animations are disabled or reduced. | With reduced motion enabled, tests verify animated transitions are suppressed; no functionality is lost. |
| NFR-3 | Safety / privacy | No network requests at runtime; no real credentials, personal information, real addresses, or payment data are requested, collected, stored, or transmitted. The only name/address inputs are explicitly fictional demo values. No real services (auth, payment, delivery, restaurants) are contacted. | Code review plus tests confirm zero outbound requests during the full user journey; name/address fields warn against real values; no payment fields are present; forms are labeled simulated; no third-party endpoints exist in the code. |
| NFR-4 | Persistence | All demo state (cart, demo display name, profile, likes, feedback, order history, and fictional order addresses) is stored in `sessionStorage` only — never `localStorage` or cookies — and is therefore lost when the browser session ends. | Inspection shows only `sessionStorage` usage for demo state; an E2E check confirms a fresh session starts empty and fictional order addresses do not persist past the session. |
| NFR-5 | Reliability | The app tolerates invalid, missing, or corrupted `sessionStorage` content and malformed sample-data edge cases by falling back to safe defaults with a visible state, never an unhandled crash. | Tests inject corrupted storage values and verify the app recovers to an empty/default state. |
| NFR-6 | Compatibility / responsiveness | Responsive layout and functionality on mobile and desktop viewport sizes in modern evergreen browsers. | Playwright runs the core journeys at a mobile and a desktop viewport; both pass. |
| NFR-7 | Testing / verification | Tests accompany each feature as it is implemented (not deferred to the end): Vitest + React Testing Library for logic/components; Playwright for end-to-end journeys. Coverage must include: location-specific results, search, filters, sorting; available/unavailable items and non-delivering restaurants; cart totals, quantity limit (6), decrease/remove, multi-restaurant behaviour; demo-name validation; simulated Success/Failure selection and cart/order invariants; charge breakdown and paise rounding; order history, profile edits, feedback, sharing fallback, reorder availability checks; empty/error states, keyboard behaviour, responsive UI, and accessibility behaviour. Checks actually run must be distinguished from checks merely recommended; a test is reported as passed only if it was run and its result observed. | Each implemented phase lands with its Vitest/RTL and (where applicable) Playwright tests passing in an observed run; verification reports list run vs. recommended checks separately. |
| NFR-8 | Governance / dependencies | No packages are installed and no dependencies are changed without explicit human approval; prefer the technologies already present in the repository (verified, not assumed). No commits, pushes, PR creation/merge, deployments, or external-system changes by the agents; no deletion of existing application code, SDLC documents, or Copilot configuration without showing exact proposed changes and obtaining approval. | `package.json` diffs require recorded human approval; repository history shows human-performed commits only. |
| NFR-9 | Performance / UX feedback | The app loads from local assets/JSON and feels responsive; any operation that is not instant shows a loading state (per FR-14). No specific numeric performance target was stated — `Not Found`. | Loading states render for simulated/non-instant operations; no numeric threshold is asserted (target `Not Found`). |
| NFR-10 | Content / locale | All prices are in INR (₹); all restaurant, menu, user, and order data is fictional sample data. | Every displayed price uses INR formatting; sample-data review confirms fictional content. |
| NFR-11 | Development launch | Running `npm run dev` opens the app in the system's default browser while the Vite development server remains running in the terminal. | On a machine with a configured default browser, run `npm run dev` and verify that the browser opens the app and the server remains running. |

## 5. Decisions

All product decisions below were made by **Kishore-K_epam on 2026-11-20**.

| # | Decision | Reason | Decided by / date |
|---|---|---|---|
| D1 | The previous cart-story implementation is missing from disk and is treated as gone; MealMap is re-implemented from scratch. Prior SDLC artifacts remain archived unchanged at `docs/sdlc/story-1/` as historical reference only. | Code no longer exists; archive preserves history. | Kishore-K_epam, 2026-11-20 |
| D2 | One SDLC cycle covers all 6 phases — a single `requirements.md` for the whole product. | Capstone scope is the full product. | Kishore-K_epam, 2026-11-20 |
| D3 | 10 sample locations are the real cities Chennai, Bengaluru, Hyderabad, Kochi, Thiruvananthapuram, Coimbatore, Madurai, Mysuru, Visakhapatnam, Vijayawada; all restaurants and menus remain fictional. | Human's chosen city list. | Kishore-K_epam, 2026-11-20 |
| D4 | "Available to order tomorrow" is schedulable: the user can schedule the item for tomorrow; "Available tomorrow" is the non-calendar display label in cart/checkout review, is display-only, and does not imply fulfillment. | Human answer to brief Q3; T10 user-selected display-label decision. | Kishore-K_epam, 2026-11-20 |
| D5 | Quantity cap is a maximum of **6 per food item**, with Add/increase controls disabled at the limit. Supersedes the archived story's silent cap of 3. | Human answer to brief Q2. | Kishore-K_epam, 2026-11-20 |
| D6 | All demo state (cart, demo display name, profile, likes, feedback, order history, and fictional order address) resets each session: `sessionStorage`, not `localStorage`. No user accounts are created. | Human answer to brief Q5, updated by amendment. | Kishore-K_epam, 2026-11-20 |
| D7 | Human will provide homepage/hero, restaurant card, menu item images, and logo/favicon first. Placeholders are NOT allowed; image-dependent implementation pauses until assets are delivered; a checklist (image, usage location, recommended dimensions/format) is presented before each image-dependent phase. | Human answer to brief Q6 + brief images policy. | Kishore-K_epam, 2026-11-20 |
| D8 | The user selects a clearly labeled simulated Success or Failure outcome. Failure shows the exact required message and creates no order or cart change; success creates the demo order, shows confirmation, and clears successfully ordered items. No real payment information is requested or processed. | Human-approved amendment; deterministic simulation without payment data. | Kishore-K_epam, 2026-11-20 |
| D9 | Simulated entry requires only a fictional display name, trimmed and validated as non-blank. No account or sign-in is provided; a valid name continues to location selection. | Human-approved amendment; no real identity or credentials. | Kishore-K_epam, 2026-11-20 |
| D10 | Feedback is 1–5 stars plus an optional comment, per food item. | Human answer. | Kishore-K_epam, 2026-11-20 |
| D11 | Popularity uses tier labels (e.g., Popular / Regular) in sample data with a defined sort order — no numeric score, no implied real sales data. | Honest simulation; brief's explicit-field rule. | Kishore-K_epam, 2026-11-20 |
| D12 | Search is one location-wide search covering both restaurants and food items. | Human answer. | Kishore-K_epam, 2026-11-20 |
| D13 | The cart supports multiple restaurants at once; the brief's one-restaurant preference is overridden and there is no clear-cart switch prompt. | Human answer to brief Q4. | Kishore-K_epam, 2026-11-20 |
| D14 | Accessibility target is WCAG 2.1 AA. | Human answer. | Kishore-K_epam, 2026-11-20 |
| D15 | Deferred findings F-12, F-14, F-15, F-16, F-19, F-21 from `docs/sdlc/story-1/design-review.md` §10 are closed as moot (the implementation they applied to no longer exists). | Fresh re-implementation. | Kishore-K_epam, 2026-11-20 |
| D16 | Use 10 uniquely named restaurants per location (100 total), assigning the supplied names in order across the 10 selected cities; add "Ruchi Suchi" as the 100th name. Every restaurant uses the same 15 selected menu items. The human authorized assigning the remaining fictional catalog fields. | Human-provided restaurant and menu names, plus human approval of the catalog summary. | Kishore-K_epam, 2026-11-20 |
| D17 | Restaurant records also have Popular/Regular popularity tiers, and restaurant lists can be sorted by popularity. Price sorting applies to menu items. | Human answer to catalog clarification. | Kishore-K_epam, 2026-11-20 |
| D18 | In a multi-restaurant cart, exclude and retain items from non-delivering restaurants while allowing eligible items to check out; block checkout only if no eligible items remain. A successful checkout creates one combined order-history entry. | Human answers to checkout clarification. | Kishore-K_epam, 2026-11-20 |
| D19 | Before simulated payment, request fictional house/building and street/locality values only, use the selected sample city, and store the fictional address with the order in session storage. Never request or transmit a real delivery address. | Human answer to address clarification. | Kishore-K_epam, 2026-11-20 |
| D20 | Calculate charges once for the combined eligible-item subtotal: delivery fee 1%, tax 2.5%, each rounded independently half-up to the nearest paise; final total is subtotal plus both charges, with no tips or other charges. | Human-approved amendment to the proposed charge interpretation. | Kishore-K_epam, 2026-11-20 |
| D21 | When a profile city changes, require confirmation if the cart is non-empty. Confirmation clears the cart and in-memory address fields, updates the selected city, and switches active browsing immediately; cancellation leaves profile city, active city, cart, and address fields unchanged. If the cart is empty, apply the change immediately and clear address fields. Never retain or check out cart lines from a different active city. Checkout uses the active city, accepts only orderable current-city items from delivering restaurants, keeps fictional house/building and street/locality fields only in page memory during checkout, and stores them only with a successful order. Reorder skips and explains items from another city. | Human-approved city/profile/address behavior amendment. | Kishore-K_epam, 2026-11-20 |
| D22 | Reorder re-checks active city, current availability, and restaurant delivery. Skip and explain saved lines whose restaurant is outside the active city, not delivering, or whose item is unavailable; never schedule unavailable items during reorder. For an available item from a delivering restaurant in the active city, add only enough saved quantity to bring that same restaurant/offering cart line up to six; if already six, skip and explain, and if only some saved units fit, add those units and report the omitted quantity. The same menu item from another restaurant in the active city is a separate cart line with its own cap. Before checkout, show a summary of additions, skips, and reductions; never place an order automatically. FR-18 scheduling from discovery/cart is unchanged. | Human-approved reorder amendment. | Kishore-K_epam, 2026-11-20 |

## 6. Risks and assumptions

| ID | Risk or assumption | Impact | Mitigation or next step |
|---|---|---|---|
| R1 | Image delivery is a hard dependency: placeholders are banned, so image-dependent work pauses until assets arrive. | Schedule risk for Phases 1–2 (and any later image-dependent work). | Present the first-batch checklist (per D7/FR-15) early; sequence non-image work first. |
| R2 | Session-only persistence (D6) interacts with scheduling (D4): a scheduled item cannot be fulfilled or revisited tomorrow in a demo session. Defined behaviour: "Available tomorrow" is display-only session metadata; no calendar date is calculated and no fulfilment occurs (FR-18). | User confusion if not labelled. | FR-18/FR-29 require explicit session-only notices. |
| R3 | Assumption: the repository's existing tooling (React, TypeScript, Vite, Vitest, RTL, Playwright) is present and sufficient; this must be verified at architecture time, not assumed (brief's instruction). | Missing dev-deps would require approval to install. | Architect verifies `package.json` before design; any additions need approval (NFR-8). |
| R4 | WCAG 2.1 AA (D14) is a broad target for a capstone; full formal audit is impractical. | Overclaiming compliance. | NFR-1 scopes verification to automated checks + keyboard journeys on key screens; residual gaps are reported honestly (NFR-7). |

## 7. Open questions

The payment, profile, sign-up, charge, and profile-city/cart questions are resolved by the approved amendments and decisions.

## 8. Out of scope

- Any backend, database, server, or API; real authentication or identity providers; real payment processing or payment-provider contact; real restaurants, users, menus, or delivery services; any runtime network requests.
- Collecting, storing, or transmitting real credentials, personal data, or payment data.
- Requesting or storing a real delivery address; checkout accepts explicitly fictional demo address values only (D19).
- Cross-session persistence of any demo state (`localStorage`, cookies, server storage) — explicitly excluded by D6.
- A clear-cart prompt when switching restaurants — excluded by D13 (multi-restaurant cart).
- Numeric popularity scores or real/implied sales data — excluded by D11.
- Real scheduling/fulfilment of "tomorrow" orders — scheduling is a recorded attribute only (D4 + D6).
- Downloading, generating, or externally linking images; placeholder images — excluded by D7.
- Installing packages or changing dependencies without explicit approval; committing, pushing, creating/merging PRs, deploying, or changing external systems (agents); deleting existing code, SDLC documents, or Copilot configuration without shown-and-approved changes.
- Reopening the archived story-1 artifacts or the deferred findings F-12, F-14, F-15, F-16, F-19, F-21 (closed as moot per D15).

## 9. Known limitations

- All demo state — display name, profile, cart, likes, feedback, order history — is lost when the browser session ends (D6/D9); users must enter a demo display name again each session. This is stated in the UI (FR-4, FR-29).
- "Scheduled for tomorrow" items cannot actually be fulfilled or revisited tomorrow in a demo session; "Available tomorrow" is the display-only session label (FR-18, R2).
- Numeric performance targets: `Not Found` in the brief (NFR-9).
- Profile city changes follow the confirmation, cart-clearing, address-field, active-browsing, checkout, and reorder rules in D21.
- Web Share API availability varies by browser; the copy fallback (FR-33) covers unsupported browsers.
- WCAG 2.1 AA verification is limited to automated checks and keyboard-journey tests, not a formal audit (R4).

## 10. Affected documentation

- `readme.md` — product overview, how to run, demo limitations (session-only state, simulated payment, demo-name entry).
- `architecture.md` (Step 2 output) — must honour these requirements, including FR-34/D22 reorder behavior, verify the existing toolchain, and decide the non-blocking open details applicable to architecture.
- `impl-plan.md` (Step 4 output) — phase ordering must respect the image-delivery gates (D7/FR-15) and include FR-34/D22 reorder behavior.
- `docs/` — any user-facing or developer documentation added per phase; test/verification reports distinguishing run vs. recommended checks (NFR-7).
- `docs/sdlc/story-1/` — **not** modified; historical archive only (D1).

## 11. Reviewer checklist

- [ ] Every requirement has an ID and an acceptance criterion.
- [ ] Every requirement traces to the story or a recorded answer.
- [ ] No requirement was invented. Missing information is marked `Not Found`.
- [ ] All blocking questions are answered. Remaining OQs are non-blocking details for architecture or sample-data design.
- [x] Human has approved this document.

---

# Approved amendment: Dedicated restaurant detail/menu view

- **Story source:** Jira EPMCDMETST-74560, retrieved through the authorized Atlassian VS Code extension; human-confirmed summary and clarifications.
- **Status:** Approved. The approved content above remains unchanged.
- **Approved by / date:** Kishore-K_epam, 2026-11-29.

## 1. User story

Issue title: “Open a dedicated restaurant detail/menu view when a restaurant is selected in MealMap (instead of expanding the menu inline in the restaurant list).”

The issue description and acceptance criteria specify that selecting a restaurant opens a dedicated detail/menu view showing the selected name and menu, without inline expansion. Returning to the list preserves the selected location and existing search/filter settings, and the user can select another restaurant. The experience works on desktop and mobile and is keyboard accessible. Automated tests cover opening, returning, and selecting another restaurant.

## 2. Clarifying questions and answers

| # | Question | Answer (human) | Status |
|---|---|---|---|
| AQ1 | What form should the detail view and return control take? | A separate in-app view replaces the list and includes a **Back to restaurants** control. | Answered |
| AQ2 | How is a restaurant selected? | Use the existing **View menu** button. | Answered |
| AQ3 | Do the current search and dietary filter apply to the detail menu? | Yes, the detail menu continues applying both. | Answered |

## 3. Functional requirements

| ID | Requirement | Source | Acceptance criterion |
|---|---|---|---|
| FR-40 | Selecting a restaurant using its existing **View menu** button opens a separate in-app detail/menu view that replaces the restaurant list and shows the selected restaurant's name and menu. Do not expand the menu inline in the list. Continue applying the current search and dietary filter to the detail menu. | EPMCDMETST-74560 reported title and acceptance criteria; AQ1–AQ3 | Activating **View menu** shows the selected restaurant's name and menu in the separate view, with the list replaced and no inline menu expansion. With a search and dietary filter active, the displayed menu continues to reflect both. |
| FR-41 | Provide **Back to restaurants** in the detail view. Returning restores the restaurant list with the selected location and existing search and filter settings preserved; the user can then select another restaurant. Preserve existing approved sort and cart behavior. | EPMCDMETST-74560 acceptance criteria; AQ1; approved FR-11–FR-13, FR-17–FR-24 and FR-39 | After opening a restaurant and selecting **Back to restaurants**, the list returns with the same location, search and filter settings; selecting another restaurant opens its name and menu. Existing approved sort and cart behavior remains available. |

## 4. Non-functional requirements

| ID | Category | Requirement | Measure |
|---|---|---|---|
| NFR-12 | Responsiveness / accessibility | The detail-view and return journey works on desktop and mobile and is keyboard accessible, consistent with existing NFR-1 and NFR-6. | Verify opening the detail view, returning, and selecting another restaurant on desktop and mobile; verify the journey can be completed using the keyboard. |
| NFR-13 | Testing | Automated tests cover opening a restaurant detail/menu view, returning to the list, and selecting another restaurant. | Automated tests exercise all three actions, consistent with existing NFR-7. |

## 5. Decisions

| # | Decision | Reason | Decided by / date |
|---|---|---|---|
| AD1 | Replace the list with a separate in-app view; use **View menu** to enter and **Back to restaurants** to return. | Human clarification of the interaction. | Kishore-K_epam, 2026-11-29 |
| AD2 | Continue applying the current search and dietary filter to the detail menu. | Human clarification of existing behavior. | Kishore-K_epam, 2026-11-29 |

## 6. Risks and assumptions

| ID | Risk or assumption | Impact | Mitigation or next step |
|---|---|---|---|
| AR1 | The draft's no-inline behavior differs from the current inline expansion in [`DiscoveryScreen.tsx`](src/features/discovery/DiscoveryScreen.tsx) and [`docs/mealmap/discovery.md`](docs/mealmap/discovery.md). | The implementation and current-behavior documentation do not yet meet the proposed amendment. | If approved, address in later SDLC stages; do not silently change existing approved content. |
| AR2 | The approved [implementation plan](impl-plan.md) T19 and [discovery documentation](docs/mealmap/discovery.md) describe expanded restaurant menus, while approved FR-39 requires a sort control inside each restaurant menu after its name. | The inline placement descriptions need reconciliation with the proposed separate view; the approved sorting behavior remains required. | Review the plan, architecture and documentation in subsequent stages while preserving FR-39 and the human's sort decision. |
| AR3 | The screenshot mentioned in the issue was not provided; linked details were not verified and no comments were displayed. | Additional visual or other context may be missing. | Obtain and review if available; do not infer requirements from unavailable material. |

## 7. Open questions

- Non-blocking: Can the referenced screenshot and any relevant linked details be provided or verified? Their contents are `Not Found`.
- No blocking questions identified from the confirmed summary and clarifications.

## 8. Out of scope

- New backend or real integrations (EPMCDMETST-74560 description).
- New routing, browser-history, persistence, or screen-reader focus-specific requirements were not requested and are not inferred.

## 9. Known limitations

- The issue title, description and acceptance criteria were retrieved through the authorized Atlassian VS Code extension in this session.
- Screenshot: `Not Found`; no comments were displayed; linked details were not verified.
- New feature-specific performance targets, error cases and security requirements: `Not Found`; existing approved requirements remain applicable.

## 10. Affected documentation

- [`architecture.md`](architecture.md), [`design-review.md`](design-review.md), and [`impl-plan.md`](impl-plan.md) — review and amend through their respective later SDLC stages if this draft is approved.
- [`docs/mealmap/discovery.md`](docs/mealmap/discovery.md) — update current inline-menu descriptions when the approved change is implemented and verified.
- [`docs/mealmap/ui-and-navigation.md`](docs/mealmap/ui-and-navigation.md) and [`docs/mealmap/testing.md`](docs/mealmap/testing.md) — review for changes after implementation and verification.

## 11. Reviewer checklist

- [x] Every new requirement has an ID and an acceptance criterion or measure.
- [x] Every new requirement traces to the reported story or a recorded answer.
- [x] Missing information is marked `Not Found`; no unavailable issue details were assumed.
- [x] No blocking questions are identified.
- [x] Human has approved this amendment.
