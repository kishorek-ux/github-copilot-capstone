# MealMap item engagement and sharing

## Reactions and feedback

Each food item provides session-only **Like**, **Dislike**, and **Clear reaction** actions. Feedback requires a 1–5 star rating and accepts an optional comment. Reactions and feedback are stored by menu-item ID through the session-state adapter; no length limit or comment normalization is applied. User comments render as text, not HTML ([`EngagementControls.tsx`](../../src/features/engagement/EngagementControls.tsx), [`useSessionEngagement.ts`](../../src/features/engagement/useSessionEngagement.ts), [`sessionStore.ts`](../../src/state/sessionStore.ts), [FR-31–FR-32](../../requirements.md#L132), [F6](../../design-review.md#L17)).

If session storage is unavailable or saved engagement data is invalid, the interface reports a visible recovery/persistence notice. In the storage-unavailable case, state lasts only while the page remains open ([`useSessionEngagement.ts`](../../src/features/engagement/useSessionEngagement.ts), [NFR-4–NFR-5](../../requirements.md#L152)).

## Sharing

Restaurant cards and menu items expose a share action. When Web Share is available, the app passes the sample title, description, and current app URL to the browser. When Web Share is unavailable, the app attempts to copy the sample text and URL to the clipboard. The interface confirms success or reports when sharing/copying is unavailable, cancelled, or denied. The app does not contact a sharing service ([`EngagementControls.tsx`](../../src/features/engagement/EngagementControls.tsx), [`shareWithFallback()`](../../src/domain/sharing/index.ts), [FR-33](../../requirements.md#L134)).

## Verification

- `npm.cmd run typecheck` — passed.
- `npm.cmd test -- src/test/engagement/sharing.test.ts src/test/engagement/EngagementFeature.test.tsx` — passed (2 files, 8 tests).
- `npx.cmd playwright test e2e/engagement.spec.ts` — passed (2 tests), covering session persistence across reload, reaction/feedback behavior, Web Share invocation, clipboard fallback, and no non-app-origin requests during those flows.

The full unit/E2E suites and T15 full-application accessibility/privacy verification were not run for T14.
