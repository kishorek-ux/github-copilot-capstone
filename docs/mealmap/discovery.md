# MealMap restaurant and menu discovery

## Data and location scope

Discovery receives the validated local catalog and the selected city from the demo profile. The list shows the ten restaurants assigned to that location and the shared fifteen-item menu. **View menu** replaces the restaurant and menu results with a separate detail view for the selected restaurant, not an inline card expansion ([`DiscoveryScreen.tsx` lines 339–358 and 597–698](../../src/features/discovery/DiscoveryScreen.tsx), [`catalog.json`](../../src/data/catalog.json)).

Restaurant cards display name, cuisine, delivery status, and popularity tier. The detail menu repeats **“Not delivering right now”** for restaurants that are not accepting orders. Menu cards display name, description, INR price, dietary class, popularity tier, and availability. `Popular`/`Regular` are text labels; no numeric popularity score is shown ([`DiscoveryScreen.tsx` lines 81–118, 128–187, and 202–299](../../src/features/discovery/DiscoveryScreen.tsx)).

Restaurant-list cards provide a favorite toggle with a visible state; the toggle is not in detail. Favorites remain selected across entry, return, and reopening, and last for the browser session; if session storage is unavailable, the UI warns that favorites last only while the page remains open. There is no favorites list or filter ([`DiscoveryScreen.tsx` lines 149–157, 202–299, and 313–314](../../src/features/discovery/DiscoveryScreen.tsx), [`useRestaurantFavorites.ts`](../../src/features/discovery/useRestaurantFavorites.ts), [`DiscoveryScreen.test.tsx` lines 268–317](../../src/test/discovery/DiscoveryScreen.test.tsx), [`requirements.md` FR-38](../../requirements.md)).

**Back to restaurants** returns to the list without resetting the active location, query, dietary filter, restaurant order, shared menu order, cart, favorites, or item engagement. Another restaurant can then be selected. Shared search, filter and sort controls, profile, cart and order controls remain available in detail ([`DiscoveryScreen.tsx` lines 302–323 and 447–721](../../src/features/discovery/DiscoveryScreen.tsx), [`DiscoveryScreen.test.tsx` lines 268–317](../../src/test/discovery/DiscoveryScreen.test.tsx), [`discovery.spec.ts` lines 138–148](../../e2e/discovery.spec.ts)).

Focus moves to the detail heading on entry and returns to the originating **View menu** button on Back; if that button is absent, it moves to the restaurant-list heading. A city change while detail is open clears the selection and returns to the new city's list, focusing its heading. A stale restaurant ID is revalidated against the active city's catalog and produces a recoverable error rather than another restaurant's menu ([`DiscoveryScreen.tsx` lines 339–358 and 369–416](../../src/features/discovery/DiscoveryScreen.tsx), [`DiscoveryScreen.test.tsx` lines 319–368](../../src/test/discovery/DiscoveryScreen.test.tsx)).

## Search, filtering, and sorting

The location-wide search matches restaurant name, description, cuisine, delivery status, or popularity tier among restaurants in the selected city. It also matches menu-item name and description in the shared menu. Each result is labeled `Restaurant` or `Menu item`; when neither type matches, the screen shows an explanatory empty state ([`discovery.ts`](../../src/domain/catalog/discovery.ts), [`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx)).

The dietary filter applies to menu items, including the detail menu, and can be reset to show all items ([`discovery.ts`](../../src/domain/catalog/discovery.ts), [`DiscoveryScreen.tsx` lines 351–353 and 597–605](../../src/features/discovery/DiscoveryScreen.tsx)).

The detail view places a menu-sort control immediately after the restaurant name. It offers Popularity: Popular first, Popularity: Regular first, Price: Low to high, and Price: High to low. It shares the global “Sort menu items” state, so either control changes the same selection used for the detail menu and the list's menu results ([`DiscoveryScreen.tsx` lines 43–79, 230–242, 351–353, and 582–605](../../src/features/discovery/DiscoveryScreen.tsx), [FR-39](../../requirements.md), [D25](../../architecture.md#18-decisions-proposed-for-human-review)).

The initial menu order is Popular-first. The location-wide “Sort restaurants” control sorts restaurants by Popular-first or Regular-first. Choosing a menu sort does not change the search query or dietary filter; sorting applies after the search and dietary filters select menu items ([`DiscoveryScreen.tsx` lines 36–37, 316–321, 347–353, and 547–587](../../src/features/discovery/DiscoveryScreen.tsx), [`discovery.ts` lines 42–69](../../src/domain/catalog/discovery.ts)).

The existing selector breaks equal-price and equal-popularity ties by name; FR-39 adds no tie-breaking requirement ([`discovery.ts`](../../src/domain/catalog/discovery.ts), [FR-39](../../requirements.md)).

To add a menu item, open a restaurant's detail menu. The shared location-wide menu list explains this action but does not add an item without a restaurant context; detail provides the existing cart controls and item engagement controls ([`DiscoveryScreen.tsx` lines 81–118, 265–287, and 671–686](../../src/features/discovery/DiscoveryScreen.tsx), [`MenuCartControls.tsx`](../../src/features/cart/MenuCartControls.tsx), [cart notes](./cart.md)).

## Approved local images and recovery

Catalog records reference only the human-approved local images. The explicit import map includes the 15 menu images and the shared restaurant-card image; it does not glob-import other files. Menu images have item-specific alternative text, while the shared restaurant image is decorative. If a reference is missing or an image fails to load, a visible fallback is rendered with appropriate accessible treatment ([`catalogImages.ts`](../../src/domain/catalog/catalogImages.ts), [`CatalogImage.tsx`](../../src/components/CatalogImage.tsx), [`asset-manifest.md`](./asset-manifest.md)).

An unavailable selected location produces a recoverable error message. Search with no restaurant or menu matches produces an empty state; detail also reports when no menu items match. The local catalog is imported and validated synchronously, so discovery does not display a transient loading state; the shared [`StatusPanel`](../../src/components/StatusPanel.tsx) supports a loading variant for views that actually wait on data ([`DiscoveryScreen.tsx` lines 270–296, 418–439, and 614–628](../../src/features/discovery/DiscoveryScreen.tsx), [`catalog/index.ts`](../../src/domain/catalog/index.ts)).

## Evidence

- Discovery behavior and image mappings: [`DiscoveryScreen.tsx`](../../src/features/discovery/DiscoveryScreen.tsx), [`discovery.ts`](../../src/domain/catalog/discovery.ts), and [`catalogImages.ts`](../../src/domain/catalog/catalogImages.ts)
- Focused component and selector tests: [`DiscoveryScreen.test.tsx`](../../src/test/discovery/DiscoveryScreen.test.tsx) and [`discovery.test.ts`](../../src/test/discovery/discovery.test.ts)
- Browser coverage: [`discovery.spec.ts`](../../e2e/discovery.spec.ts)
- Catalog shape and approved asset records: [`catalog.md`](./catalog.md), [`asset-checklist.md`](./asset-checklist.md), and [`asset-manifest.md`](./asset-manifest.md)

### T19 verification (2026-11-29)

These results predate the dedicated detail view and do not verify the current implementation. Run:
- `npm.cmd test -- src/test/discovery/DiscoveryScreen.test.tsx` — 13 tests passed.
- `npm.cmd run typecheck` — passed.
- `npm.cmd run test:e2e -- discovery.spec.ts --grep=shares` — one Chromium keyboard test passed.

Not run: the full browser suite and a feature-specific accessibility audit. These checks do not establish additional persistence, pricing, or tie-breaking behavior.

### Favorites verification (2026-11-26)

Historical results, predating the dedicated detail view. Run:
- `npm.cmd run typecheck` — passed.
- `npm.cmd test -- src/test/state/sessionStore.test.ts src/test/discovery/DiscoveryScreen.test.tsx src/test/engagement/EngagementFeature.test.tsx` — 81 tests passed.
- `npm.cmd run test:e2e -- e2e/discovery.spec.ts --grep "toggles restaurant favorites"` — one Chromium test passed, including reload and a fresh browser context.
- `npm.cmd test` — 160 tests passed.
- `npm.cmd run test:e2e -- e2e/discovery.spec.ts e2e/t15-cross-feature.spec.ts` — nine Chromium tests passed, including the existing keyboard journey and key-screen axe audit.

Not run for this change: full browser suite, a favorites-specific keyboard journey, and an axe audit of the favorited state. The key-screen audit is not a formal accessibility assessment.

Historical checks run during T8 implementation (not current detail-view verification):

- `npm.cmd run typecheck` — passed.
- `npm.cmd test -- src/test/catalog/catalog.test.ts src/test/discovery/discovery.test.ts src/test/discovery/DiscoveryScreen.test.tsx src/test/App.test.tsx src/test/onboarding/onboarding.test.tsx` — passed (5 files, 20 tests).
- `npm.cmd run build` — passed.
- `npm.cmd run test:e2e -- e2e/discovery.spec.ts e2e/onboarding.spec.ts e2e/shell.spec.ts` — passed (10 tests).

The full unit suite and the full-application accessibility audit were not run for T8.

Current T74560-2 verification and its limitations are recorded in [testing.md](./testing.md#t74560-2-current-verification).
