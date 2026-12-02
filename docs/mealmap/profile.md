# MealMap demo profile

## Profile fields and persistence

The demo profile contains only a fictional display name, one selected sample city, and an optional dietary preference. It has no email, phone, password, real name, or address fields. The profile validator enforces the allowed keys and values in [`sessionStore.ts`](../../src/state/sessionStore.ts); the edit form is [`ProfileEditor.tsx`](../../src/features/profile/ProfileEditor.tsx). Profile changes are written to the versioned `profile` session domain and end with the browser session ([`sessionStore.ts`](../../src/state/sessionStore.ts), [FR-4 and FR-30](../../requirements.md)).

The app creates one synchronous canonical owner in [`App.tsx`](../../src/App.tsx) and passes it through onboarding to discovery ([`OnboardingFlow.tsx`](../../src/features/onboarding/OnboardingFlow.tsx), [`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx)). It owns profile and derived active city, cart, checkout-address draft, orders, validated catalog, and the checkout command. The address draft is held only in the owner's page-memory state and is never written as a separate session domain ([`appStateOwner.ts`](../../src/state/appStateOwner.ts), [T11 checkout handler](../../src/domain/checkout/index.ts)).

## City changes (D21)

Saving profile fields without changing the selected city updates the session profile. A city change is routed through the owner's `city-confirm` intent handler ([`cityConfirmCommand.ts`](../../src/features/profile/cityConfirmCommand.ts)). If the latest cart is empty, the handler immediately publishes the updated profile/active city and clears the address draft. If the latest cart is non-empty, the editor lists the cart and requires confirmation. Confirmation publishes the target profile and active city together with an empty cart and null address draft; cancellation does not call the command and leaves canonical state untouched.

The confirmation carries a freshness token derived from the active city, profile, cart, draft, and catalog. The command handler compares that token to the latest owner state before applying the transition. A stale prompt is not applied; the editor refreshes its confirmation against the latest cart and requires a new confirmation when that cart remains non-empty ([`appStateOwner.ts`](../../src/state/appStateOwner.ts), [`ProfileEditor.tsx`](../../src/features/profile/ProfileEditor.tsx), [`ProfileFeature.test.tsx`](../../src/test/profile/ProfileFeature.test.tsx)).

The active city scopes discovery and checkout. The owner removes cross-city lines while hydrating persisted state and rejects cart updates containing cross-city lines; checkout reads the canonical active city at commit time ([`appStateOwner.ts`](../../src/state/appStateOwner.ts), [`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx), [`checkout/index.ts`](../../src/domain/checkout/index.ts)). A profile city change clears the full cart, not only ineligible lines.

## Verification

Focused D21 behavior is covered by [`ProfileFeature.test.tsx`](../../src/test/profile/ProfileFeature.test.tsx) and [`profile.spec.ts`](../../e2e/profile.spec.ts). Test commands and results are reported with the implementation change; no unrun check is described here as passing.
