import catalogData from '../../data/catalog.json';
import { validateCatalog } from './validateCatalog';

export * from './types';
export {
  filterAndSortMenuItems,
  filterAndSortRestaurants,
} from './discovery';
export type {
  DietaryFilter,
  MenuSortOrder,
  PopularityOrder,
} from './discovery';
export { validateCatalog } from './validateCatalog';

/** Revalidates the bundled, local-only JSON catalog and returns a recoverable result. */
export function loadLocalCatalog() {
  return validateCatalog(catalogData);
}
