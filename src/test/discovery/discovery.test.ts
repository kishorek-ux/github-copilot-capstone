import { describe, expect, it } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import {
  filterAndSortMenuItems,
  filterAndSortRestaurants,
} from '../../domain/catalog';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

const catalog = getCatalog();

describe('discovery selectors', () => {
  it('returns ten restaurants for every selected location in deterministic popularity order', () => {
    for (const location of catalog.locations) {
      const locationRestaurants = catalog.restaurants.filter(
        (restaurant) => restaurant.locationId === location.id,
      );
      const popularFirst = filterAndSortRestaurants(
        locationRestaurants,
        '',
        'popular-first',
      );
      const regularFirst = filterAndSortRestaurants(
        locationRestaurants,
        '',
        'regular-first',
      );

      expect(popularFirst).toHaveLength(10);
      expect(popularFirst.map(({ popularityTier }) => popularityTier)).toEqual([
        'Popular',
        'Popular',
        'Popular',
        'Popular',
        'Popular',
        'Regular',
        'Regular',
        'Regular',
        'Regular',
        'Regular',
      ]);
      expect(regularFirst.map(({ popularityTier }) => popularityTier)).toEqual([
        'Regular',
        'Regular',
        'Regular',
        'Regular',
        'Regular',
        'Popular',
        'Popular',
        'Popular',
        'Popular',
        'Popular',
      ]);
    }
  });

  it('searches restaurant and menu text without changing the selected-location boundary', () => {
    const chennaiRestaurants = catalog.restaurants.filter(
      (restaurant) => restaurant.locationId === 'chennai',
    );
    const bengaluruRestaurants = catalog.restaurants.filter(
      (restaurant) => restaurant.locationId === 'bengaluru',
    );

    expect(
      filterAndSortRestaurants(chennaiRestaurants, '  DOSA ', 'popular-first').map(
        ({ name }) => name,
      ),
    ).toEqual(['Dosa Corner']);
    expect(
      filterAndSortRestaurants(bengaluruRestaurants, 'Amma Kitchen', 'popular-first'),
    ).toEqual([]);
    expect(
      filterAndSortMenuItems(catalog.menuItems, 'dosa', 'all', 'popular-first').map(
        ({ name }) => name,
      ),
    ).toEqual(['Masala Dosa', 'Plain Dosa']);
  });

  it('filters menu items by diet and restores all items when cleared', () => {
    expect(
      filterAndSortMenuItems(
        catalog.menuItems,
        '',
        'non-vegetarian',
        'popular-first',
      ).map(({ name }) => name),
    ).toEqual(['Chicken Biryani', 'Chicken Curry']);
    expect(filterAndSortMenuItems(catalog.menuItems, '', 'all', 'popular-first')).toHaveLength(15);
  });

  it('sorts menu items by popularity and both price directions with stable name ties', () => {
    const popularFirst = filterAndSortMenuItems(catalog.menuItems, '', 'all', 'popular-first');
    const regularFirst = filterAndSortMenuItems(catalog.menuItems, '', 'all', 'regular-first');
    const lowToHigh = filterAndSortMenuItems(
      catalog.menuItems,
      '',
      'all',
      'price-low-to-high',
    );
    const highToLow = filterAndSortMenuItems(
      catalog.menuItems,
      '',
      'all',
      'price-high-to-low',
    );

    expect(popularFirst[0].name).toBe('Chicken Biryani');
    expect(popularFirst[6].popularityTier).toBe('Popular');
    expect(popularFirst[7].popularityTier).toBe('Regular');
    expect(regularFirst[0].name).toBe('Chicken Curry');
    expect(lowToHigh[0].name).toBe('Filter Coffee');
    expect(lowToHigh[lowToHigh.length - 1].name).toBe('Chicken Biryani');
    expect(highToLow[0].name).toBe('Chicken Biryani');
    expect(highToLow[highToLow.length - 1].name).toBe('Filter Coffee');
    expect(lowToHigh.map(({ priceInr }) => priceInr)).toEqual(
      lowToHigh.map(({ priceInr }) => priceInr).slice().sort((left, right) => left - right),
    );
  });
});
