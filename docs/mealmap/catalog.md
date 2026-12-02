# MealMap sample catalog

## Data shape and scope

The catalog is fictional sample data bundled as local JSON; `loadLocalCatalog()` imports that file directly and returns a validation result rather than fetching data from a service ([`catalog.json`](../../src/data/catalog.json), [`index.ts`](../../src/domain/catalog/index.ts)). The location, restaurant, shared-menu, and menu-item contracts are defined in [`types.ts`](../../src/domain/catalog/types.ts).

The JSON is normalized into:

- 10 ordered location records with stable IDs, display city, and state abbreviation ([`catalog.json`](../../src/data/catalog.json)).
- 100 restaurant records, each with a fictional description, location reference, cuisine, delivery status, Popular/Regular tier, and shared-menu-set reference ([`catalog.json`](../../src/data/catalog.json)).
- 15 shared menu-item records with fictional descriptions, positive integer INR prices, dietary class, tier, and availability ([`catalog.json`](../../src/data/catalog.json)).
- One `shared-menu-v1` menu set that points to the 15 stable menu-item IDs; every restaurant refers to this set ([`catalog.json`](../../src/data/catalog.json)).

The approved location order, state abbreviations, restaurant assignments/order, menu names/order, and required sample-data mixes are enforced by the catalog validator ([`validateCatalog.ts`](../../src/domain/catalog/validateCatalog.ts)). Popularity sorting is defined by the label order `Popular`, then `Regular`; no numeric popularity value is part of the catalog contract ([`types.ts`](../../src/domain/catalog/types.ts)).

## Validation and recovery

`validateCatalog(value: unknown)` checks the version and record shapes, required fields and enum values, safe positive integer INR prices, exact approved location/restaurant/menu lists and counts, unique IDs/names, per-location assignments, cuisine/delivery/diet/availability/tier coverage, and the menu-set and location references. It returns either a typed `Catalog` or a recoverable `{ success: false, error }` result for invalid catalog input ([`validateCatalog.ts`](../../src/domain/catalog/validateCatalog.ts)). The catalog test suite checks the exact lists, per-location counts and uniqueness, shared-menu references, required field mixes, absent image mappings, rejection of external image references, and malformed/version/reference recovery ([`catalog.test.ts`](../../src/test/catalog/catalog.test.ts)).

## Images: approved assets bound to catalog records

The human supplied and approved one local, non-generated image for each of the 15 shared menu items, one shared restaurant-card image for all 100 restaurants, and the homepage hero, logo, and favicon. The exact paths and reuse mappings are recorded in the [asset checklist](./asset-checklist.md) and [asset manifest](./asset-manifest.md). Each restaurant and menu record now has the approved relative `imageRef` in the local catalog; an explicit import map binds only those approved files to the rendered images ([`catalog.json`](../../src/data/catalog.json), [`catalogImages.ts`](../../src/domain/catalog/catalogImages.ts)). The type permits omitted optional image references, and the validator accepts only relative local paths ([`types.ts`](../../src/domain/catalog/types.ts), [`validateCatalog.ts`](../../src/domain/catalog/validateCatalog.ts)).

F7 is resolved: the human decided on 2026-11-20 that no numeric image-size/loading limit is required and requested that the approved original images be used unchanged. T6's asset intake, mapping, and budget decision are recorded in the manifest and checklist. Discovery uses only the approved local mappings; other files present in `src/resources/` remain unapproved ([`catalogImages.ts`](../../src/domain/catalog/catalogImages.ts), [`asset-manifest.md`](./asset-manifest.md), [`impl-plan.md`](../../impl-plan.md)).

## Verification

Current catalog and discovery verification results are recorded in the [discovery notes](./discovery.md). T5-specific checks are not restated here.
