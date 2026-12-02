# MealMap onboarding and locations

## Demo entry

The welcome screen displays the approved local MealMap logo and hero image and has a clearly labeled **Continue as demo** action. It offers no sign-in or account-creation flow. The name form accepts only a fictional display name, trims whitespace, and shows a helpful message when the value is blank. It does not ask for email, phone number, password, or other real personal information ([`OnboardingFlow.tsx`](../../src/features/onboarding/OnboardingFlow.tsx), [`AppShell.tsx`](../../src/app/AppShell.tsx)).

The UI warns users that the name must be fictional and that demo profile/activity lasts only for the current browser session. A profile is stored in the `sessionStorage`-backed adapter after the user selects a location; it contains the trimmed display name and selected city, with no account credentials ([`sessionStore.ts`](../../src/state/sessionStore.ts)).

## Location selection

After a nonblank name is entered, the flow requires one of the ten validated local sample locations before completing onboarding. The radio options come from `loadLocalCatalog()`; the catalog validator enforces the approved city list. The continue action stays disabled until one location is selected. After saving the session-only demo profile, the flow opens discovery for the selected city ([`catalog/index.ts`](../../src/domain/catalog/index.ts), [`validateCatalog.ts`](../../src/domain/catalog/validateCatalog.ts), [`OnboardingFlow.tsx`](../../src/features/onboarding/OnboardingFlow.tsx), [`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx)).

The flow does not infer a city from browser location, use a network service, or request a real delivery address.

## Storage notices

If session storage is unavailable, the UI explains that the profile remains only while the page is open. If a stored profile is malformed or incompatible, the UI explains that the demo starts fresh. These messages correspond to the adapter's typed read/write results ([`sessionStore.ts`](../../src/state/sessionStore.ts), [`OnboardingFlow.tsx`](../../src/features/onboarding/OnboardingFlow.tsx)).

## Verification

The focused unit and browser tests for blank-name rejection, name trimming, the exact ten locations, required location selection, session profile storage, fresh-session entry, and keyboard operation are in [`onboarding.test.tsx`](../../src/test/onboarding/onboarding.test.tsx) and [`onboarding.spec.ts`](../../e2e/onboarding.spec.ts). Current combined verification of onboarding integration and discovery is recorded in the [discovery notes](./discovery.md).
