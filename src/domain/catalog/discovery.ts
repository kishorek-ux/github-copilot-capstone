import { POPULARITY_SORT_ORDER } from './types';
import type {
  CatalogMenuItem,
  CatalogRestaurant,
  DietaryClass,
} from './types';

export type PopularityOrder = 'popular-first' | 'regular-first';
export type MenuSortOrder =
  | PopularityOrder
  | 'price-low-to-high'
  | 'price-high-to-low';
export type DietaryFilter = 'all' | DietaryClass;

function normalizedQuery(query: string): string {
  return query.trim().toLowerCase();
}

function includesQuery(query: string, ...values: string[]): boolean {
  return query.length === 0 || values.some((value) => value.toLowerCase().includes(query));
}

function comparePopularity(
  left: CatalogRestaurant | CatalogMenuItem,
  right: CatalogRestaurant | CatalogMenuItem,
  order: PopularityOrder,
): number {
  const leftIndex = POPULARITY_SORT_ORDER.indexOf(left.popularityTier);
  const rightIndex = POPULARITY_SORT_ORDER.indexOf(right.popularityTier);
  const popularityDifference =
    order === 'popular-first' ? leftIndex - rightIndex : rightIndex - leftIndex;

  return popularityDifference || left.name.localeCompare(right.name, 'en');
}

export function filterAndSortRestaurants(
  restaurants: readonly CatalogRestaurant[],
  query: string,
  order: PopularityOrder,
): CatalogRestaurant[] {
  const search = normalizedQuery(query);

  return restaurants
    .filter((restaurant) =>
      includesQuery(
        search,
        restaurant.name,
        restaurant.description,
        restaurant.cuisine,
        restaurant.deliveryStatus,
        restaurant.popularityTier,
      ),
    )
    .slice()
    .sort((left, right) => comparePopularity(left, right, order));
}

export function filterAndSortMenuItems(
  menuItems: readonly CatalogMenuItem[],
  query: string,
  dietaryFilter: DietaryFilter,
  order: MenuSortOrder,
): CatalogMenuItem[] {
  const search = normalizedQuery(query);
  const matchingItems = menuItems.filter(
    (item) =>
      (dietaryFilter === 'all' || item.dietaryClass === dietaryFilter) &&
      includesQuery(search, item.name, item.description),
  );

  if (order === 'price-low-to-high') {
    return matchingItems.slice().sort(
      (left, right) => left.priceInr - right.priceInr || left.name.localeCompare(right.name, 'en'),
    );
  }
  if (order === 'price-high-to-low') {
    return matchingItems.slice().sort(
      (left, right) => right.priceInr - left.priceInr || left.name.localeCompare(right.name, 'en'),
    );
  }

  return matchingItems
    .slice()
    .sort((left, right) => comparePopularity(left, right, order));
}
