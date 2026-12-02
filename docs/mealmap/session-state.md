# MealMap session state

## Scope and persistence

The typed, versioned session-state adapter persists the approved demo profile, cart lines, item likes, restaurant favorites, item feedback, and order history in `sessionStorage`. If storage is unavailable or a storage access/write throws, it keeps values in memory for the lifetime of that store instance. It does not use a longer-lived persistence mechanism or a backend. The adapter is [`src/state/sessionStore.ts`](../../src/state/sessionStore.ts), with focused tests in [`src/test/state/sessionStore.test.ts`](../../src/test/state/sessionStore.test.ts).

[`src/state/appStateOwner.ts`](../../src/state/appStateOwner.ts) defines the synchronous canonical owner created once by [`src/App.tsx`](../../src/App.tsx) for profile/active city, cart, checkout-address draft, order history, and validated catalog state. Onboarding and discovery receive this same owner; discovery does not create a second owner ([`OnboardingFlow.tsx`](../../src/features/onboarding/OnboardingFlow.tsx), [`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx)). The address draft is page-memory-only; the catalog is validated local data and is not persisted by the adapter. Owner snapshots are defensive copies. City-confirm, checkout, and reorder use intent-based command interfaces; handlers receive the owner's latest canonical state and return either a complete next state or a no-change decision. The city-confirm handler checks a freshness token before applying a city change ([`cityConfirmCommand.ts`](../../src/features/profile/cityConfirmCommand.ts)). T11 wires checkout through the same boundary: its commit carries only the simulated outcome, and the handler reads the latest city, cart, address draft, catalog, and orders, then revalidates before publishing. Failure returns no change; success publishes one complete in-memory transition. T12 reorder carries only an order ID; the handler finds that order in the latest canonical order history, re-reads the active city, cart, and catalog, prepares eligible additions and skips, and publishes the resulting cart through the same owner command. It does not create or submit an order. The shared primitives and focused owner tests are in [`src/test/state/appStateOwner.test.ts`](../../src/test/state/appStateOwner.test.ts); profile behavior tests are in [`src/test/profile/ProfileFeature.test.tsx`](../../src/test/profile/ProfileFeature.test.tsx); checkout integration tests are in [`src/test/checkout/`](../../src/test/checkout/); reorder tests are in [`src/test/orders/`](../../src/test/orders/).

The approved requirements specify session-only demo state and safe recovery for missing or invalid content ([`requirements.md`, FR-4, FR-24, FR-29–FR-32, NFR-4–NFR-5](../../requirements.md)). The architecture calls for versioned per-domain records and a synchronous canonical command owner, and explicitly excludes longer-lived persistence ([`architecture.md`, C9, Demo persistence, AD3](../../architecture.md)).

Implementation evidence: the stored-domain types, validators, safe defaults, storage exception handling, and memory-only fallback are defined in [`sessionStore.ts`](../../src/state/sessionStore.ts). Canonical state validation, defensive snapshots, publication, and intent handler contracts are defined in [`appStateOwner.ts`](../../src/state/appStateOwner.ts).

Discovery's selected restaurant and list/detail view, query, dietary filter, and sort choices are local to the mounted screen, not additional persisted domains. Back changes the selection without resetting the other state; a city change clears it. Existing cart, favorite, and item-engagement state remains owned by its existing hooks/owner ([`DiscoveryScreen.tsx` lines 302–323, 369–393, and 597–612](../../src/features/discovery/DiscoveryScreen.tsx), [`sessionStore.ts`](../../src/state/sessionStore.ts)). The approved design adds no routing, browser-history, view persistence, dependency, or backend behavior ([D23–D28](../../architecture.md#18-decisions-proposed-for-human-review), [T74560 scope](../../impl-plan.md)).

## Stored domains

| Domain | Stored concepts | Empty/default value |
|---|---|---|
| `profile` | Demo display name, selected sample city, optional dietary preference | `null` |
| `cart` | Restaurant and offering identifiers, quantity, optional scheduled-for string | `[]` |
| `likes` | Per-item liked, disliked, or cleared state | `{}` |
| `restaurantFavorites` | Favorite restaurant identifiers, separate from item likes | `[]` |
| `feedback` | Per-item 1–5 rating and optional comment | `{}` |
| `orders` | Session order identifiers, timestamp string, simulation marker, cart-line data, fictional address and city, and INR totals represented as integer paise | `[]` |
| `checkoutAddressDraft` | Fictional house/building and street/locality draft, held by the in-memory owner only | `null` |
| `catalog` | Locally bundled catalog after `validateCatalog` succeeds; not stored in `sessionStorage` | Validated local catalog, or `null` with a validation error |

Profile cities and dietary preferences are checked against the approved finite values. Cart quantities are restricted to 1–6, each restaurant/offering pair may appear once, and an optional scheduling label must be non-blank. Feedback ratings are restricted to 1–5, and order paise totals to non-negative safe integers. Display names, cart identifiers, order identifiers/timestamps, and fictional address values must be non-blank; their stored strings are not normalized and have no added length limit or date-format rule. Optional feedback comments are checked by type only. The address draft permits string values while being edited, including blank intermediate values, and is not stored separately. Catalog input is validated using [`validateCatalog`](../../src/domain/catalog/validateCatalog.ts). The owner keeps `activeCity` derived from the canonical profile city. A non-empty cart must resolve to restaurants in that active city: stale cross-city lines are removed during owner hydration and cross-city cart updates are rejected. Order records require a `simulated: true` marker and contain no real identity or payment fields. The stored-domain shapes and checks are defined in [`sessionStore.ts`](../../src/state/sessionStore.ts); owner-state checks are in [`appStateOwner.ts`](../../src/state/appStateOwner.ts).

## Envelope and keys

Each persisted domain has an independent key: `mealmap:session:<domain>`, where `<domain>` is `profile`, `cart`, `likes`, `restaurantFavorites`, `feedback`, or `orders`. Each value is JSON with this shape:

```json
{
  "domain": "cart",
  "version": 1,
  "data": []
}
```

Version `1` is the current envelope version. The domain field must match the key, and the domain data must pass its validator before it is returned or written. Writes that fail validation are rejected and do not call storage.

The key prefix, envelope version, and read/write validation are implemented in [`sessionStore.ts`](../../src/state/sessionStore.ts). Each key is independent: publishing a complete in-memory transition is synchronous, but the adapter may perform separate storage writes for changed persisted domains. Those writes are not a database transaction and are not claimed to be cross-key atomic. Checkout keeps its address draft out of storage and persists the fictional address only in a successful order record; order and cart writes remain separate domains.

## Read recovery notices

`read(domain)` returns the recovered or stored `value`, a typed `notice`, and a `persistence` status:

| Notice | Meaning |
|---|---|
| `null` | A valid version-1 value was read. |
| `missing` | The domain key was absent; the domain's safe default is returned. |
| `malformed` | JSON, envelope shape, domain marker, or domain data was invalid; the safe default is returned. |
| `incompatible-version` | The envelope has an integer version other than `1`; the safe default is returned. |
| `storage-unavailable` | Session storage could not be obtained or used; memory-only state is returned or retained. |

`persistence` is `session` when session storage was used and `memory-only` after it becomes unavailable. Reads and writes return defensive copies, so mutation of a caller's result does not mutate adapter-held memory. The T7 onboarding flow surfaces profile read/write notices, including memory-only storage and profile recovery. Checkout reports when successful order/cart updates use the memory-only fallback. Discovery reports favorites recovery and memory-only fallback; other session-state domains do not yet present all recovery notices in the UI ([`useRestaurantFavorites.ts`](../../src/features/discovery/useRestaurantFavorites.ts)). The adapter does not erase invalid stored data during a read. D21 profile-city behavior is implemented by T13 through the app-state owner's city-confirm command; D22 reorder behavior is implemented separately by T12 through the same command owner.

## Verification

The focused tests exercise missing, malformed, incompatible-version, and unavailable-storage recovery for persisted domains, valid envelope writes, invalid-write rejection, and absence of longer-lived persistence and network APIs. Owner tests cover catalog/domain validation, defensive state, memory-only updates, and intent handlers receiving the latest state before a single complete in-memory publication. T12 reorder tests also check that the command uses the selected current order and the latest city, cart, and catalog, with visible review results for newly ineligible lines ([`reorder.test.ts`](../../src/test/orders/reorder.test.ts), [`OrdersFeature.test.tsx`](../../src/test/orders/OrdersFeature.test.tsx)). Observed T12 verification commands and results are listed in [order-history verification](./order-history-and-reorder.md#verification); other checks are not implied by those results.
