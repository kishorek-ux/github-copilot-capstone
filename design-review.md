# Design review: MealMap

- **Reviewed documents:** `requirements.md`, `architecture.md`, `.github/instructions/documentation.instructions.md`, `.github/templates/design-review.md`, and relevant current planning/asset documentation
- **Reviewer (human):** Not specified; AI-assisted document review
- **Review date:** 2026-11-20
- **Review status:** Complete — D21 and D22 requirements, architecture amendments, and amended implementation plan are approved. The selected implementation tasks remain to be executed and verified.
- **Development launch amendment review:** Completed 2026-11-26; implementation requires a separately approved plan.
- **Restaurant favorites amendment review:** Accepted by Kishore-K_epam, 2026-11-26; plan approval remains required.

## 1. Findings

| ID | Finding | Severity (High / Medium / Low) | Evidence (file or section) | Status (Confirmed / Uncertain) | Human decision / state |
|---|---|---|---|---|---|
| F1 | The architecture had contradictory approval status: its header said **Approved**, while §10 said it was Draft. | High | Prior `architecture.md` §10 | Confirmed | **Resolved** — Kishore-K_epam authorized updating §10 to match the approved header and clarify that implementation remains gated; correction applied 2026-11-20. |
| F2 | Profile city editing had been underspecified: active browsing and existing cart behavior needed a product decision. | Medium | `requirements.md` FR-30, §5 D21; `architecture.md` header, C2/C5/C6/C9, §4 items 5–8, and `Profile.changeCity` | Confirmed | **Resolved** — D21 is human-approved in both `requirements.md` and the current `architecture.md`: with a non-empty cart, confirm against latest state; confirmation atomically clears cart/address draft and switches canonical profile/active city; cancel changes nothing; an empty-cart change applies immediately and clears the draft. OQ-1/F2 is not an outstanding product decision; the plan and T13 scope are approved. |
| F3 | Checkout and demo-entry inputs were described as fictional, but the architecture did not explicitly require the visible “do not enter real information” warning. | Medium | `requirements.md` FR-2, FR-25, NFR-3; prior `architecture.md` C2, C6 | Confirmed | **Resolved** — Kishore-K_epam authorized explicit fictional-only warnings at name and address entry; C2, C6, data flow, and `Checkout.submit` now specify them. |
| F4 | Privacy verification was underspecified: the architecture did not name an observable test for outbound requests across the full journey. | Medium | `requirements.md` NFR-3 and NFR-7; prior `architecture.md` C10 and §4 | Confirmed | **Resolved** — Kishore-K_epam authorized a Playwright full-journey request observer that fails on outbound requests to a non-app origin; C10 now specifies it. The test has not been implemented or run. |
| F5 | Automated WCAG checking was an unresolved dependency, while NFR-1 requires automated checks. | Medium | `requirements.md` NFR-1, NFR-8; prior `architecture.md` §3, AD6, and §9 | Confirmed | **Resolved at architecture level** — Kishore-K_epam approved `@axe-core/playwright` as the proposed dev dependency. It is not installed and no audit has run. |
| F6 | Input-validation policy remains incomplete for user-entered strings. The architecture specifies name/address validation but no maximum lengths or treatment of control characters or arbitrarily long feedback comments. T14 documentation records that feedback comments render as text; no length/normalization limit is approved. | Medium | `requirements.md` FR-2, FR-25, FR-30, FR-32, NFR-5; `architecture.md` C2/C6/C8/C9 and §5; `docs/mealmap/engagement.md` “Reactions and feedback” | Uncertain | **Open** — safe text rendering is documented for T14; human input is still needed before defining length/normalization limits. Do not invent bounds. |
| F7 | The architecture had described image provenance/mapping as unknown and asked whether an image-size/loading budget was needed, contradicting approved asset evidence. | Low | `architecture.md` §3 “Images,” §6, §8 R2, §9, §10; `docs/mealmap/asset-manifest.md`; `docs/mealmap/asset-checklist.md`; `docs/mealmap/catalog.md` “Images” | Confirmed | **Resolved** — architecture now records the approved 19 original assets/mappings, the unchanged-originals requirement, no numeric size/loading limit, and the restriction on other files under `src/resources/`. Catalog/application binding remains an implementation verification concern. |
| F8 | The D22-aligned implementation plan required a separate approval after the approved architecture amendment. | High | `requirements.md` §5 D21/D22; approved `architecture.md` header and AD7–AD8; `impl-plan.md` header, T12/T13, §§3/5/7 | Confirmed | **Resolved** — Kishore-K_epam approved the amended plan and authorized the T4/T11 follow-ups plus T12/T13/T15/T16; T14 is already complete. The approval date is `Not Found`. This records approval only; implementation and verification remain incomplete. |
| F9 | City changes, checkout, and reorder could commit against stale profile/cart/address/catalog snapshots without a canonical commit rule. | Medium | `architecture.md` C2/C5–C7/C9, §4 items 5–9, `AppStateCommands.commit`, `Profile.changeCity`, `Checkout.commit`, `Orders.reorder`, and R10 | Confirmed | **Resolved at architecture level** — the current design makes C9/AppStateCommands the synchronous authority; commands take user intent rather than render snapshots, read latest canonical state, revalidate, publish complete transitions, and visibly reject/recompute stale operations. City confirmation is atomic in the live state, cancellation is a no-op, and the architecture explicitly does not claim cross-key ACID persistence. Runtime behavior is not assessed here. |
| F10 | The architecture previously lacked the required reorder-to-six policy, including partial fit and same-named offerings at separate restaurants. | Medium | `requirements.md` FR-22/FR-34 and §5 D22; `architecture.md` C5/C7/C9, D22 traceability, §4 item 9, `Orders.reorder`, Cart line contract | Confirmed | **Resolved at architecture level** — the revised architecture matches approved D22: add only fitting saved units to the same restaurant/offering line up to six; skip/explain a full line; report omitted quantity on partial fit; separate restaurant lines; never schedule unavailable items during reorder; show additions/skips/reductions before checkout and never submit automatically. FR-18 discovery/cart scheduling is explicitly unchanged. The T12 plan and feature note now reflect this behavior; implementation and verification remain. |
| F11 | Order records retain fictional addresses, so history must not expose the address fields. | Medium | `requirements.md` FR-25/FR-28 and NFR-3–NFR-4; `architecture.md` C7 and proposed Order data contract; `docs/mealmap/order-history-and-reorder.md` “Session-only order history” | Confirmed | **Resolved at architecture level** — the current Order contract retains the address only in the successful session order and expressly says order-history UI never renders address fields; the feature note agrees. Runtime behavior is not assessed here. |
| F12 | Approved D22 reorder requirements needed to be reflected in the implementation plan and feature note. | High | `requirements.md` FR-22/FR-34 and §5 D22; `impl-plan.md` T12, §§3/5; `docs/mealmap/order-history-and-reorder.md` “Reorder behavior” | Confirmed | **Resolved as a documentation inconsistency** — the approved T12 plan and feature note specify partial additions up to six, separate restaurant/offering lines, skip reasons, no unavailable-item scheduling, a pre-checkout summary, and no automatic submission. Implementation behavior is not verified here. |
| F13 | Automatic browser launch depends on the operating system and a configured default browser; server readiness alone does not demonstrate that a browser opened. | Low | `requirements.md` NFR-11; `architecture.md` development launch amendment | Confirmed | Verify browser launch on a configured desktop when authorized; report unobserved browser behavior separately. |
| F14 | The initial FR-38 session-retention wording conflicted with the architecture's memory-only fallback, which may lose favorites on reload if session storage is unavailable. | Medium | [`requirements.md`](requirements.md) FR-38; [`architecture.md`](architecture.md) restaurant favorites amendment; [`sessionStore.ts`](src/state/sessionStore.ts) storage fallback | Confirmed | **Resolved** — Kishore-K_epam approved page-only fallback with a visible warning on 2026-11-26; FR-38 now states this exception. Implementation and verification remain pending. |

## 2. Requirement coverage

“Covered” means the architecture assigns a component or explicit design behavior; it does not mean implemented or verified. “Partial” identifies an unresolved design/test detail. Requirements remain authoritative.

| Requirement ID | Covered by component | Gap? |
|---|---|---|
| FR-1 | C1 App shell; C2 Demo onboarding | No |
| FR-2 | C2 Demo onboarding; C9 Session-state adapter | No |
| FR-3 | C2 Demo onboarding | No |
| FR-4 | C2 Demo onboarding; C9 Session-state adapter | No |
| FR-5 | C1 App shell; C2 Demo onboarding; C4 Discovery | No |
| FR-6 | C3 Local catalog; §3 Catalog and Runtime integrations | No; architecture specifies local JSON/no network; verification of current catalog conformance remains outside this document review |
| FR-7 | C3 Local catalog; C4 Discovery | No; approved image mappings are recorded in the asset manifest; catalog/application bindings remain for implementation verification |
| FR-8 | C3 Local catalog; C4 Discovery | No; cuisine mix is covered by the catalog contract; catalog validation is an implementation/verification matter |
| FR-9 | C3 Local catalog; C4 Discovery | No; catalog contract covers required fields |
| FR-10 | C3 Local catalog; C4 Discovery | No |
| FR-11 | C4 Discovery | No |
| FR-12 | C4 Discovery | No |
| FR-13 | C4 Discovery | No |
| FR-14 | C1 App shell; C3 Local catalog; C4 Discovery | No |
| FR-15 | C3 Local catalog and asset repository; §6 image gate | No; approved 19-asset batch and mappings are documented; retain the gate for any unapproved files/roles |
| FR-16 | C1 shared UI; C3 asset repository; §5 accessible status contract | No |
| FR-17 | C5 Cart domain | No |
| FR-18 | C5 Cart domain; C9 Session-state adapter | No |
| FR-19 | C4 Discovery; C5 Cart eligibility | No |
| FR-20 | C5 Cart domain and view | No |
| FR-21 | C5 Cart domain | No |
| FR-22 | C5 Cart domain and view | No |
| FR-23 | C5 Cart domain; C6 Checkout | No |
| FR-24 | C5 Cart domain; C9 Session-state adapter | No |
| FR-25 | C6 Checkout and payment simulation | No; fictional-only warning is now explicit |
| FR-26 | C6 Checkout and payment simulation | No |
| FR-27 | C6 Checkout; §4 outcome selection | No; exact failure-message behavior is stated |
| FR-28 | C6 Checkout; C7 Order history; C9 Session-state adapter | No |
| FR-29 | C7 Order history; C9 Session-state adapter | No |
| FR-30 | C2 Demo onboarding/profile; C5 Cart domain; C9 Session-state adapter; §4 city transition | No — D21 is approved in requirements and architecture; confirmation, atomic cart/address clearing, cancellation, and active-city update are specified. OQ-1/F2 is resolved; implementation is gated by amended-plan approval (F8). |
| FR-31 | C8 Engagement; C9 Session-state adapter | No |
| FR-32 | C8 Engagement; C9 Session-state adapter | No |
| FR-33 | C8 Engagement; §5 Share contract | No |
| FR-34 | C7 Order history and reorder; C5 cart identity/cap; C9 latest-state command; `Orders.reorder` contract | No — architecture, amended plan, and feature note cover each D22 rule, including current-city/availability/delivery skips with reasons, partial add to six, separate restaurant lines, pre-checkout summary/no submission, and unchanged FR-18 scheduling. Runtime implementation remains unverified. |
| FR-35 | C1 App shell and navigation | No |
| FR-36 | C1 App shell and shared UI | No |
| FR-37 | C1 App shell; NFR-2 behavior | No |
| FR-38 | C4 restaurant-list toggle; C9 session adapter; C10 verification | No design gap — approved page-only fallback and visible warning resolve F14; implementation and verification remain pending. |
| NFR-1 | C1 App shell; C10 Verification suite | No; `@axe-core/playwright` is selected, not yet installed or run (F5) |
| NFR-2 | C1 App shell; C10 Verification suite | No |
| NFR-3 | C2, C3, C6, C8, C9; C10 Verification suite | No; fictional-only warnings and a Playwright outbound-request observation approach are specified (F3, F4) |
| NFR-4 | C9 Session-state adapter | No |
| NFR-5 | C3, C5, C6, C7, C9 | No |
| NFR-6 | C1 App shell; C10 Verification suite | No |
| NFR-7 | C10 Verification suite | No; C10 specifies a full-journey outbound-request assertion (F4) |
| NFR-8 | §3 Technology choices; AD6 | No |
| NFR-9 | C1 App shell; C3 Local catalog; §6 local assets | No numeric performance target is specified; human asset decision says no numeric image-size/loading limit is required (F7). |
| NFR-10 | C3 Local catalog; C4 Discovery; C5 Cart; C6 Checkout; C7 Order history | No |
| NFR-11 | `architecture.md` development launch amendment | No design gap; implementation and desktop verification remain pending (F13). |

## 3. Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| RK1 | Contradictory architecture status could confuse later SDLC gates about whether Step 2 was approved. | Medium | High | **Resolved:** §10 now matches the approved header and states implementation remains gated. (F1) | Human / document owner |
| RK2 | City edits, checkout, or reorder could act on stale profile/cart/address state. | Medium | High | The architecture now specifies latest-state canonical commands and atomic live-state transitions, with stale-command feedback; implementation remains unverified. (F9) | Architecture owner / implementer |
| RK3 | Users may enter real personal data despite the demo-only intent. | Medium | High | Explicit fictional-only warnings are now required; verify them in tests and do not request additional personal data. (F3) | Product owner / implementer |
| RK4 | A “no network” privacy claim may not be backed by an observed end-to-end verification. | Low | High | Architecture now specifies a Playwright request observer; implement and run it before claiming the measure passed. (F4) | Verification owner |
| RK5 | WCAG 2.1 AA may be overclaimed before the approved checker is installed and run. | Medium | Medium | Add the approved checker during implementation and report audit scope and limitations accurately. (F5) | Human / accessibility owner |
| RK6 | Unbounded user strings or unsafe rendering could affect UI, storage reliability, or privacy expectations. | Low | Medium | Agree input bounds if needed; render user-provided values as text and test malformed/oversized storage inputs. (F6) | Human / architecture owner |
| RK7 | Unlisted files under `src/resources/` may be mistaken for approved assets. | Low | Low | **Resolved in architecture:** only the 19 listed original assets/mappings are approved, must remain unchanged, and no numeric size/loading limit is required. Verify catalog/application bindings during implementation. (F7) | Architecture owner |
| RK8 | Starting work against an unapproved D22-aligned plan could bypass the implementation gate. | Medium | High | **Resolved:** the amended plan is approved and the selected implementation scope is recorded; report only observed implementation/verification results. (F8) | Human / document owner |
| RK9 | Stale city/cart/address snapshots could cause a checkout or reorder to commit after a city transition or apply a transition to a cart changed during confirmation. | Medium | High | Architecture specifies a synchronous canonical command owner and stale revalidation/review response; implementation verification remains for a later stage. (F9) | Architecture owner / implementer |
| RK10 | Reorder may exceed the per-item cap, fail to report partial fit, merge same offerings across restaurants, schedule unavailable items, or proceed without a summary. | Medium | Medium | The approved architecture, amended plan, and feature note record D22's partial-add/cap/identity/skip/summary/no-submit rules; implementation tests remain required. (F10, F12) | Implementer / verification owner |
| RK11 | Address values may be unnecessarily exposed in order-history UI if the generic order-display contract is followed literally. | Low | Medium | Architecture and feature documentation both exclude address fields from history rendering; runtime verification remains later work. (F11) | Architecture owner / verification owner |

## 4. Agreed decisions

| # | Decision | Finding(s) addressed | Decided by / date |
|---|---|---|---|
| DD1 | Preserve approved product constraints: demo-name-only entry/no accounts; `sessionStorage`-only demo state; fictional address only; user-selected simulated Success/Failure with no real payment information; charges on the combined eligible subtotal with a 1% fee and 2.5% tax each rounded half-up to paise; retain non-delivering restaurant cart items after successful checkout of eligible items. This review does not alter or reopen those decisions. | Context for F2–F7; does not resolve findings | Kishore-K_epam, 2026-11-20 (`requirements.md` §5 D6, D8, D9, D18–D20; user review context) |
| DD2 | D21 profile-city/cart/address behavior and D22 reorder behavior are approved in `requirements.md` and `architecture.md`; OQ-1/F2 is resolved. The amended plan and selected T4/T11/T12/T13/T15/T16 scope are also approved. | F2, F8 | Kishore-K_epam (`requirements.md` §5 D21/D22; `architecture.md` header/status; D22 architecture approval date: Not Found) |
| DD3 | No input-length/normalization limits are approved (F6 remains open). Current asset documentation records approval of the listed 19 original assets/mappings and the human's decision that no numeric image-size/loading limit is required; use originals unchanged (F7). | F6, F7 | Kishore-K_epam, 2026-11-20 (`docs/mealmap/asset-manifest.md`; `docs/mealmap/asset-checklist.md`) |
| DD4 | Correct the stale Draft statement in `architecture.md` §10; the approved architecture does not authorize implementation by itself. | F1 | Kishore-K_epam, 2026-11-20 |
| DD5 | Require visible fictional-only warnings at demo-name and checkout-address entry points. | F3 | Kishore-K_epam, 2026-11-20 |
| DD6 | Specify a Playwright request observer across the full journey that fails on outbound requests to a non-app origin. | F4 | Kishore-K_epam, 2026-11-20 |
| DD7 | Approve `@axe-core/playwright` as a proposed dev dependency; do not install it during design review. | F5 | Kishore-K_epam, 2026-11-20 |
| DD8 | Approved D22/FR-34 defines partial reorder-to-six, skip reasons, separate restaurant lines, a pre-checkout summary, no auto-submit, and no change to FR-18 scheduling. The architecture, amended plan, and feature note record these rules; implementation remains to be verified. | F10, F12 | Kishore-K_epam (`requirements.md` §3 FR-34 and §5 D22) |
| DD9 | Retain the successful-order address as required, but exclude address fields from history rendering; this contract is explicit in the architecture and feature note. No separate human approval of the display rule was found. | F11 | Existing document evidence; separate human decision/date: Not Found (`architecture.md` Order contract; `docs/mealmap/order-history-and-reorder.md`) |

## 5. Required changes to architecture.md

Earlier approved changes F1, F3, F4, and F5 are recorded as applied. D21/F2 and D22/FR-34 are approved in requirements and architecture. F7's asset decision and architecture correction are resolved. The current architecture addresses F9–F11. The plan and feature note align with D21/D22, and the amended plan is approved. This review is restricted to `design-review.md`; no plan or feature-note edits were made by the reviewer.

- [x] **F1:** Align §10 status text with the approved header; implementation remains gated.
- [x] **F2:** Reflect approved D21 profile-city/cart/address behavior in requirements and architecture; OQ-1 is resolved, and the D21/D22-aligned plan is approved.
- [x] **F3:** Specify visible fictional-only warnings at name/address entry.
- [x] **F4:** Specify full-journey Playwright observation of outbound requests.
- [x] **F5:** Record the approved `@axe-core/playwright` choice; installation and test execution remain for later stages.
- [ ] **F6:** Clarify safe handling/rendering of user-provided strings; add length/normalization rules only if the human approves them.
- [x] **F7:** Replace stale asset claims with the approved 19-asset mappings, unchanged-originals requirement, no-budget decision, and unapproved-file boundary; retain catalog/application binding verification for implementation.
- [x] **F8:** Record human approval of the D21/D22-aligned amended implementation plan and the selected task scope.
- [x] **F9:** Define the latest-state authoritative command boundary, atomic live-state city transition, checkout/reorder revalidation, and visible stale-command handling; the current architecture records these semantics.
- [x] **F10:** Specify partial reorder additions up to six, restaurant/offering identity, skip reasons, omitted quantities, pre-checkout summary/no submission, and unchanged FR-18 scheduling; the architecture, amended plan, and feature note now record the D22 contract. Runtime behavior remains unverified.
- [x] **F11:** Explicitly exclude saved address fields from order-history rendering; the current architecture records this rule.
- [x] **F12:** Align the approved T12 plan and order-history feature note with D22; runtime behavior remains unverified.

## 6. Open questions

- **F6:** Should maximum lengths/normalization rules be defined for display name, fictional address fields, and feedback comments? No such limits are approved; do not invent them.
- **F8 — Resolved:** The human approved the amended D21/D22-aligned implementation plan and selected the T4/T11 follow-ups plus T12/T13/T15/T16; T14 is already complete.
- **F12 — Resolved:** The approved T12 plan and feature note reflect D22. No additional product decision or documentation gate remains; implementation and verification are still pending.

## 7. Known limitations

- This review examined root `requirements.md`, root `architecture.md`, the prior `design-review.md`, `.github/instructions/documentation.instructions.md`, `.github/templates/design-review.md`, `impl-plan.md`, and relevant current asset/catalog, reorder, and UI documentation. It reviewed repository documentation only; no application source was inspected and no tests or commands were run.
- Existing feature notes report past test results, but this review did not rerun or independently validate those checks. Findings concern document-level design and consistency, not implementation quality or runtime behavior.
- Requirement coverage records architectural intent only; it is not evidence that features, accessibility, privacy, performance, or tests are implemented or pass.
- D22 requirements and architecture approval are recorded. The selected implementation tasks remain unimplemented and unverified.

## 8. Affected documentation

- `architecture.md` — D21/D22 are approved; F7 and F9–F11 are addressed.
- `requirements.md` — remains the approved source of truth and was not edited.
- `impl-plan.md` — amended to align with approved D21/D22 and F9 and approved by the human; the reviewer did not edit the plan.
- `docs/mealmap/order-history-and-reorder.md` and `docs/mealmap/ui-and-navigation.md` — now reflect D22 reorder and resolved OQ-1/D21 city decisions. Runtime behavior remains unverified.
- `docs/mealmap/asset-manifest.md`, `asset-checklist.md`, and `catalog.md` — current evidence of approved asset mapping and the no-budget decision (F7); not edited.
- `design-review.md` — this review record.

## 9. Reviewer checklist

- [x] Every finding has a severity, evidence status (Confirmed/Uncertain), and a recorded human-decision/state entry.
- [x] Uncertain findings were not treated as resolved.
- [x] D21/D22 requirements and architecture approval, amended plan approval, and selected implementation scope are recorded distinctly.
- [x] The approved plan and selected task scope are recorded; related plan/feature documentation aligns with D21/D22.
- [x] All requirements have coverage or a recorded gap; FR-30 reflects approved D21 and FR-34 reflects the full approved D22 architecture contract.

---

## Amendment review — restaurant menu price sorting (EPMCDMETST-74137)

- **Reviewed documents:** [`requirements.md`](requirements.md) FR-13/FR-39 and NFR-1/NFR-7; [`architecture.md`](architecture.md) FR-39 amendment, C4/C10, and discovery data flow; `.github/templates/design-review.md`; `.github/instructions/documentation.instructions.md`
- **Review date:** 2026-11-29
- **Reviewer:** AI-assisted document review; individual reviewer name: Not specified
- **Review status:** Approved by Kishore-K_epam, 2026-11-29. This approval does not authorize implementation.
- **Scope:** This addition reviews only the Jira EPMCDMETST-74137 amendment. Earlier review content is preserved. No other requirement or prior decision is reopened.

### 1. Findings

| ID | Finding | Severity | Evidence (file or section) | Status | Human decision / state |
|---|---|---|---|---|---|
| F15 | The architecture promises shared sort state across restaurant menus and global food results, but does not state its lifetime when discovery views are left and revisited. Simultaneous sharing is covered; behavior across navigation/remount is not specified in FR-39. This is an ambiguity, not a requirement gap, and no persistence requirement is inferred. | Low | `requirements.md` FR-39 and note that shared state was selected; `architecture.md` FR-39 amendment, “Ownership and flow” and “Boundaries” | Confirmed (document omission) | **Decided:** Keep the existing state lifetime; add no navigation or persistence requirement (DD11). |
| F16 | The architecture calls each menu sort control accessible and plans keyboard checks, but does not explicitly describe the accessible name/current selection conveyed by each repeated control. NFR-1 provides general accessibility criteria, so this is not a confirmed requirement-coverage gap; the level of feature-specific detail is uncertain. | Low | `requirements.md` FR-13, FR-39, NFR-1; `architecture.md` FR-39 amendment, C4, and C10 | Uncertain | **Decided:** Keep the existing accessibility requirements; add no feature-specific architecture requirement (DD11). |

### 2. Requirement coverage

“Covered” describes documented architectural intent only; it is not implementation or test evidence.

| Requirement ID | Covered by component | Gap? |
|---|---|---|
| FR-39 | C4 and the approved menu-price-sorting amendment | No for the stated placement, two price directions, unchanged initial order before selection, shared results, and filter preservation. F15 is a lifecycle clarification, not missing coverage of the stated requirement. |
| FR-13 | C4; existing global sort control, popularity sorting, and visible active-sort indication are expressly retained | No; implementation-level interaction remains unverified. |
| FR-12 | C4; the amendment says sorting leaves dietary filters unchanged | No. |
| FR-11 | C4; location-wide search remains in the discovery flow | No new gap identified by this amendment. |
| NFR-1 / NFR-7 | C4’s accessible-control commitment and C10’s keyboard/accessibility verification plan | No confirmed coverage gap; the human chose to retain the existing accessibility requirements (DD11). |

### 3. Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| RK12 | If controls do not use the same live sort state, a selection in one menu could disagree with other restaurant menus or global food results. | Medium | Medium | In the later implementation/verification stages, check that selecting either direction from each control updates all specified views consistently. The architecture already proposes shared state and one selector. | Architecture owner / verification owner |
| RK13 | A default price sort or an unintended reorder could replace the existing order before the user chooses price sorting. | Low | Medium | Verify the unselected initial order and both price directions; do not infer a new default or reset behavior beyond FR-39. | Implementer / verification owner |
| RK14 | Sorting might accidentally reset search or dietary filters, or regress the existing global control/popularity sort. | Medium | Medium | Verify both price directions with active search and dietary filters, and verify existing global/popularity sorting and visible active-sort indication remain intact. | Implementer / verification owner |
| RK15 | Repeated menu controls could be keyboard-reachable but fail to communicate which menu they affect or which sort is active to assistive technology. | Low | Medium | Verify control labels, focus visibility/order, selected-sort communication, and keyboard operation against existing accessibility requirements. | Accessibility / verification owner |

### 4. Agreed decisions

| # | Decision | Finding(s) addressed | Decided by / date |
|---|---|---|---|
| DD10 | The requirements amendment and architecture amendment for EPMCDMETST-74137 are recorded as approved on 2026-11-29. This pre-review approval is not a decision on F15/F16 and does not approve this review or authorize planning/implementation. | Context only; does not resolve F15 or F16 | Human approval recorded in `requirements.md` and `architecture.md`, 2026-11-29; reviewer identity beyond those documents: Not Found |
| DD11 | Keep the existing sort-state lifetime without adding navigation or persistence requirements, and retain the existing accessibility requirements without adding a feature-specific architecture requirement. | F15, F16 | Kishore-K_epam, 2026-11-29 |

### 5. Required changes to architecture.md

None identified for the explicitly stated FR-39 behavior. The human chose the existing requirements for F15 and F16 (DD11); no architecture edit is requested.

### 6. Open questions

- None.

### 7. Known limitations

- This is a document-only review of the specified requirement and architecture amendment and the applicable repository template/instructions. No application source was inspected, no tests or commands were run, and no network request was made.
- The architecture’s verification plan is intent only. This review does not establish that shared state, initial order, filtering, accessibility, or preservation of existing behavior is implemented or passes.
- This amendment does not add requirements for price validation, currency conversion, equal-price tie-breaking, sorting persistence, or a reset control; the approved documents explicitly leave these behaviors outside the amendment.

### 8. Affected documentation

- `design-review.md` — appended this reviewable amendment; all earlier content is preserved.
- `requirements.md` and `architecture.md` — reviewed as evidence only; not modified.
- No other file was modified.

### 9. Reviewer checklist

- [x] FR-39 and the relevant existing requirements were checked against the architecture; coverage or uncertainty is recorded.
- [x] Findings have severity, document evidence, and Confirmed/Uncertain status.
- [x] Risks for shared state, initial order, filtering, accessibility, and existing behavior are recorded.
- [x] Human decisions for F15 and F16 are recorded.
- [x] The requirements/architecture amendment approval is distinguished from approval of this review.
- [x] No architecture changes, planning, or implementation were performed.

---

## Amendment review — dedicated restaurant detail/menu view (EPMCDMETST-74560)

- **Reviewed documents:** [`requirements.md`](requirements.md) FR-11–FR-13, FR-17–FR-24, FR-31–FR-41, NFR-1/NFR-6/NFR-7/NFR-12/NFR-13; [`architecture.md`](architecture.md) §§13–22 and baseline component/technology/risk sections; `.github/templates/design-review.md`; `.github/instructions/documentation.instructions.md`
- **Review date:** 2026-11-29
- **Reviewer:** AI-assisted document review; individual reviewer name: Not specified
- **Review status:** Approved by Kishore-K_epam, 2026-11-29. This review does not authorize implementation.
- **Scope:** Document-only review of the approved EPMCDMETST-74560 requirements and architecture amendments. Prior review content above is preserved. D24, D26, and D27 are treated as recorded human decisions, not as this review's approval.

### 1. Findings

| ID | Finding | Severity | Evidence (file or section) | Status | Human decision / state |
|---|---|---|---|---|---|
| F17 | The approved favorites requirement locates the favorite control on the restaurant list. The architecture originally did not clearly establish whether the favorite toggle also appeared in detail. | Low | `requirements.md` FR-38 (restaurant-list control); `architecture.md` §§13–14, 16, D24 and D28 | Uncertain | **Decided:** Keep the toggle on the list only and retain favorite state across navigation (D28). |

### 2. Requirement coverage

“Covered” means documented architectural intent only; this review did not verify implementation or test results. Baseline rows reflect the existing architecture component ownership and the earlier coverage review in this file. F17 records the only new scope ambiguity found.

| Requirement ID | Covered by component | Gap? |
|---|---|---|
| FR-1 | C1/C2 | No new gap identified |
| FR-2 | C2/C9 | No new gap identified |
| FR-3 | C2 | No new gap identified |
| FR-4 | C2/C9 | No new gap identified |
| FR-5 | C1/C2/C4 | No new gap identified |
| FR-6 | C3 | No new gap identified |
| FR-7 | C3/C4 | No new gap identified |
| FR-8 | C3/C4 | No new gap identified |
| FR-9 | C3/C4 | No new gap identified |
| FR-10 | C3/C4 | No new gap identified |
| FR-11 | C4 | No; location-wide search remains in discovery and its query is applied to the detail menu |
| FR-12 | C4 | No; current dietary filter is applied to the detail menu |
| FR-13 | C4 | No; restaurant/menu sorting and active sort behavior are retained |
| FR-14 | C1/C3/C4 | No new gap identified; invalid restaurant identity has a recoverable list/status path in §17 |
| FR-15 | C3 | No new gap identified |
| FR-16 | C1/C3 | No new gap identified |
| FR-17 | C5 | No; detail menu reuses existing cart operations |
| FR-18 | C5/C9 | No new gap identified |
| FR-19 | C4/C5 | No new gap identified |
| FR-20 | C5 | No new gap identified |
| FR-21 | C5 | No new gap identified |
| FR-22 | C5 | No new gap identified |
| FR-23 | C5/C6 | No; detail actions retain the existing multi-restaurant/city/delivery eligibility contract |
| FR-24 | C5/C9 | No new gap identified |
| FR-25 | C6 | No new gap identified |
| FR-26 | C6 | No new gap identified |
| FR-27 | C6 | No new gap identified |
| FR-28 | C6/C7/C9 | No new gap identified |
| FR-29 | C7/C9 | No new gap identified |
| FR-30 | C2/C5/C9 | No; active city remains canonical and a city change returns discovery to the new city's list |
| FR-31 | C8/C9 | No; item engagement state is retained across the view transition |
| FR-32 | C8/C9 | No new gap identified |
| FR-33 | C8 | No; existing share/fallback behavior is reused |
| FR-34 | C5/C7/C9 | No new gap identified |
| FR-35 | C1/C4/C10 | No; responsive detail/list verification is planned |
| FR-36 | C1/C4 | No; native controls and visible focus are retained |
| FR-37 | C1 | No new gap identified |
| FR-38 | C4/C9/C10 | Required list control and session behavior are covered; F17 is resolved by D28. |
| FR-39 | C4/C10 | No; shared menu sort state/selector, both price directions, initial order, and filter preservation are retained |
| FR-40 | C3/C4/C10 | No; separate view replaces the list, is entered by View menu, and applies current search/filter |
| FR-41 | C4/C5/C9/C10 | No; Back to restaurants restores list state; approved sort/cart behavior is preserved and another restaurant can be selected |
| NFR-1 | C1/C4/C10 | No new gap identified; keyboard/accessibility verification is planned |
| NFR-2 | C1/C10 | No new gap identified |
| NFR-3 | C2/C3/C6/C8/C9/C10 | No new gap identified; no new service, network request, or user data is proposed |
| NFR-4 | C9 | No new gap identified; view state is transient and not persisted |
| NFR-5 | C3/C5/C6/C7/C9 | No new gap identified; invalid selected IDs have a specified recoverable path |
| NFR-6 | C1/C4/C10 | No; desktop/mobile checks are planned |
| NFR-7 | C10 | No; focused automated coverage is planned, not reported as run |
| NFR-8 | §15; no new dependency proposed | No new gap identified |
| NFR-9 | C1/C3 | No new numeric performance target is introduced |
| NFR-10 | C3/C4/C5/C6/C7 | No new gap identified |
| NFR-11 | Development-launch amendment | No new gap identified; unrelated to this view change |
| NFR-12 | C1/C4/C10 | No; responsive and keyboard journeys are included in proposed verification |
| NFR-13 | C10 | No; automated entry, return, and another-restaurant tests are specified in §§14 and 21 |

### 3. Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| RK16 | When the originating View menu button no longer exists on return (notably after a city change), focus restoration could fail or target a stale element. | Low | Medium | D27 explicitly requires focus to the list heading when the originating button is absent; D26 returns to the new city's list. In later verification, exercise the combined city-change/absent-origin case as well as ordinary return and assert focus reaches the heading. | C4 / C10 |
| RK17 | A detail view could retain stale restaurant content after the canonical city changes or after a selected restaurant ID is no longer valid. | Low | Medium | D26 and R16 require return to the new city's list and revalidation; §17 forbids rendering a different restaurant's menu for an invalid ID. Verify both city transition and invalid-ID recovery later. | C4 / C10 |
| RK18 | View replacement could unintentionally reset shared filters/sorts or bypass established cart, favorites, and engagement behavior. | Medium | Medium | §§13–17 keep the discovery owner mounted and reuse existing selectors/hooks/commands; §21 proposes state-retention and interaction tests. D28 keeps the favorite toggle on the list. | C4 / C5 / C8 / C9 / C10 |
| RK19 | A small automated keyboard/viewport test set cannot establish formal WCAG conformance or guarantee usability on every device. | Low | Medium | Follow NFR-1/NFR-6 and NFR-12, exercise the documented mobile/desktop journey and focus behavior, and report automated/manual coverage limits; the architecture does not claim formal conformance. | C10 |
| RK20 | Static local data and an in-app state transition introduce no new remote scaling or dependency boundary; catalog conformance and actual responsiveness remain unverified. | Low | Low | Retain local catalog/no-network and no-new-dependency constraints; verify behavior in later approved implementation and verification stages. No new scaling target is inferred. | C3 / C10 |

### 4. Agreed decisions

| # | Decision | Finding(s) addressed | Decided by / date |
|---|---|---|---|
| DD12 | Keep shared search/diet/sort and profile/cart/order controls available in detail mode while replacing the result/list area. | Context for FR-40/FR-41; does not decide F17 | Kishore-K_epam, 2026-11-29 (`architecture.md` D24) |
| DD13 | If the active city changes while detail is open, return to that new city's restaurant list. | Context for RK16/RK17; does not decide F17 | Kishore-K_epam, 2026-11-29 (`architecture.md` D26) |
| DD14 | Move focus to the detail heading on entry; on return restore focus to the originating button, or the restaurant-list heading if that button is absent. | Context for RK16 | Kishore-K_epam, 2026-11-29 (`architecture.md` D27) |
| DD15 | Keep the restaurant favorite toggle on list cards only and retain favorite state across navigation. | F17 | Kishore-K_epam, 2026-11-29 (`architecture.md` D28) |

These decisions do not constitute approval of this review.

### 5. Required changes to architecture.md

- No unconditional architecture change is identified for FR-40/FR-41, NFR-12/NFR-13, city-change handling, stale-restaurant handling, focus fallback, or preservation of approved filtering, sorting, cart, and engagement behavior.
- F17 is resolved by D28: the architecture now states that the favorite toggle remains on list cards and its state is retained.

### 6. Open questions

- No ticket-specific questions remain. The unrelated existing F6 remains open.

### 7. Known limitations

- This review examined requirements and architecture documents only, plus the applicable template and documentation instructions. No application source was inspected; no tests/commands were run; no network access, package installation, or implementation activity occurred.
- Architecture verification steps are proposals, not evidence that responsive layouts, keyboard/focus behavior, state preservation, or automated tests pass.
- The previous review's open F6 concerning input length/normalization remains open; this amendment introduces no new free-text input and does not resolve or reopen F6.
- The architecture's no-network/client-only and no-new-dependency choices address security-boundary and dependency concerns at the design level. Runtime privacy, failure recovery, performance, and compatibility remain unverified.

### 8. Affected documentation

- `design-review.md` — this separate amendment; all prior content is retained.
- `requirements.md` — reviewed as evidence only; not modified. `architecture.md` — clarified after the human's F17 decision.
- Later approved stages may need to align the implementation plan and discovery/UI/testing documentation with the dedicated view and D28.
- No other file was modified.

### 9. Reviewer checklist

- [x] Every functional and non-functional requirement in the current requirements document was checked against the architecture; coverage or the F17 ambiguity is recorded.
- [x] Findings have severity, documentary evidence, Confirmed/Uncertain status, and an explicit human-decision state.
- [x] D24, D26, and D27 are recorded as existing human decisions and are not represented as approval of this review.
- [x] City changes, stale restaurant identity, focus fallback, mobile/keyboard behavior, shared controls, sorting/filtering, cart/favorites, security, error handling, scalability, testability, and dependencies were considered.
- [x] The architecture amendment's approval is distinguished from this review's approval and implementation authorization.
- [x] Only `design-review.md` was modified; no implementation, tests, network access, installation, staging, or commit was performed.
