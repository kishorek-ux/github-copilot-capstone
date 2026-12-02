import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import { CatalogImage } from '../../components/CatalogImage';
import { DiscoveryScreen } from '../../features/discovery/DiscoveryScreen';
import { useRestaurantFavorites } from '../../features/discovery/useRestaurantFavorites';
import { createSessionStore, sessionStore } from '../../state/sessionStore';
import type { SampleCity } from '../../state/sessionStore';
import { createTestAppStateOwner } from '../createTestAppStateOwner';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function renderDiscovery(city: SampleCity = 'Chennai', catalog = getCatalog()) {
  return render(<DiscoveryScreen owner={createTestAppStateOwner(city, 'Demo Visitor', catalog)} />);
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('location-specific discovery', () => {
  it('toggles distinct restaurants and retains favorites only for the current session', () => {
    sessionStore.write('likes', { idli: 'liked' });
    const view = renderDiscovery();
    const favorite = screen.getByRole('button', { name: 'Favorite Amma Kitchen' });
    const other = screen.getByRole('button', { name: 'Favorite Idli House' });

    expect(favorite).toHaveAttribute('aria-pressed', 'false');
    expect(within(screen.getByRole('article', { name: 'Restaurant: Amma Kitchen' }))
      .getByText('Not favorited')).toBeInTheDocument();
    fireEvent.click(favorite);
    expect(favorite).toHaveAttribute('aria-pressed', 'true');
    expect(other).toHaveAttribute('aria-pressed', 'false');
    expect(within(screen.getByRole('article', { name: 'Restaurant: Amma Kitchen' }))
      .getByText('Favorited')).toBeInTheDocument();
    expect(sessionStore.read('likes').value).toEqual({ idli: 'liked' });

    view.unmount();
    const secondView = renderDiscovery();
    const restored = screen.getByRole('button', { name: 'Favorite Amma Kitchen' });
    expect(restored).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(restored);
    expect(restored).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(restored);
    secondView.unmount();
    window.sessionStorage.clear();
    renderDiscovery();
    expect(screen.getByRole('button', { name: 'Favorite Amma Kitchen' }))
      .toHaveAttribute('aria-pressed', 'false');
  });

  it('warns when favorites storage is invalid and recovers safely', () => {
    window.sessionStorage.setItem('mealmap:session:restaurantFavorites', '{bad json');
    renderDiscovery();
    expect(screen.getByText('Saved favorites could not be read, so favorites have been reset.'))
      .toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Favorite Amma Kitchen' }))
      .toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps favorites for the page and warns when storage is unavailable', () => {
    const store = createSessionStore(() => undefined);
    const { result } = renderHook(() => useRestaurantFavorites(getCatalog(), store));

    expect(result.current.notice).toMatch(/only while this page remains open/i);
    act(() => result.current.toggle('restaurant-001'));
    expect(result.current.favorites).toEqual(['restaurant-001']);
    expect(result.current.notice).toMatch(/only while this page remains open/i);
    act(() => result.current.toggle('restaurant-001'));
    expect(result.current.favorites).toEqual([]);
  });

  it('preserves consecutive favorite toggles before a render', () => {
    const store = createSessionStore(() => undefined);
    const { result } = renderHook(() => useRestaurantFavorites(getCatalog(), store));

    act(() => {
      result.current.toggle('restaurant-001');
      result.current.toggle('restaurant-002');
    });
    expect(result.current.favorites).toEqual(['restaurant-001', 'restaurant-002']);
  });

  it('renders the location restaurants and all shared menu fields with local images', () => {
    renderDiscovery();

    const restaurantRegion = screen.getByRole('region', { name: 'Restaurants in Chennai' });
    const menuRegion = screen.getByRole('region', { name: 'Menu items' });
    expect(within(restaurantRegion).getAllByRole('article')).toHaveLength(10);
    expect(within(menuRegion).getAllByRole('article')).toHaveLength(15);

    const ammaKitchen = within(restaurantRegion).getByRole('article', {
      name: 'Restaurant: Amma Kitchen',
    });
    expect(within(ammaKitchen).getByText('South Indian')).toBeInTheDocument();
    expect(within(ammaKitchen).getByText('Delivering now')).toBeInTheDocument();
    expect(within(ammaKitchen).getByText('Popular')).toBeInTheDocument();
    expect(within(ammaKitchen).getByRole('button', { name: 'View menu for Amma Kitchen' })).toBeInTheDocument();
    const idliHouse = within(restaurantRegion).getByRole('article', {
      name: 'Restaurant: Idli House',
    });
    expect(within(idliHouse).getByText('Not delivering right now')).toBeInTheDocument();

    const dosa = within(menuRegion).getByRole('article', {
      name: 'Menu item: Masala Dosa',
    });
    expect(within(dosa).getByText(/fictional crisp dosa/i)).toBeInTheDocument();
    expect(within(dosa).getByText('₹120')).toBeInTheDocument();
    expect(within(dosa).getByText('Vegetarian')).toBeInTheDocument();
    expect(within(dosa).getByText('Popular')).toBeInTheDocument();
    expect(within(dosa).getByText('Available to order')).toBeInTheDocument();
    expect(within(dosa).getByRole('img', { name: 'Masala Dosa' }).getAttribute('src')).not.toMatch(
      /^https?:/,
    );
  });

  it('replaces discovery results with a focused detail view and returns to the list', () => {
    renderDiscovery();

    const viewMenu = screen.getByRole('button', { name: 'View menu for Amma Kitchen' });
    fireEvent.click(viewMenu);

    const detail = screen.getByRole('region', { name: 'Menu for Amma Kitchen' });
    expect(screen.getByRole('heading', { name: 'Amma Kitchen', level: 2 })).toHaveFocus();
    expect(within(detail).getAllByRole('article')).toHaveLength(15);
    expect(
      within(detail).getByRole('article', { name: 'Menu item: Gulab Jamun' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Restaurants in Chennai' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Menu items' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Favorite Amma Kitchen' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share Amma Kitchen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit profile' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View cart/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Order history' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    expect(screen.getByRole('region', { name: 'Restaurants in Chennai' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View menu for Amma Kitchen' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'View menu for Idli House' }));
    expect(screen.getByRole('heading', { name: 'Idli House', level: 2 })).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Menu for Idli House' })).toBeInTheDocument();
  });

  it('shares initial menu order and both price directions between detail and global results', () => {
    const catalog = getCatalog();
    renderDiscovery('Chennai', catalog);
    const globalSort = screen.getByRole('combobox', { name: 'Sort menu items' });
    const globalMenu = screen.getByRole('region', { name: 'Menu items' });
    const names = (region: HTMLElement) => within(region).getAllByRole('article')
      .map((item) => item.getAttribute('aria-label')?.replace('Menu item: ', ''));
    const prices = (region: HTMLElement) => names(region)
      .map((name) => {
        const item = catalog.menuItems.find((candidate) => candidate.name === name);
        if (!item) throw new Error(`Unknown menu item: ${name}`);
        return item.priceInr;
      });
    const expectPriceOrder = (region: HTMLElement, direction: 'ascending' | 'descending') => {
      const values = prices(region);
      values.slice(1).forEach((value, index) => {
        if (direction === 'ascending') expect(values[index]).toBeLessThanOrEqual(value);
        else expect(values[index]).toBeGreaterThanOrEqual(value);
      });
    };
    const initialNames = [
      'Chicken Biryani', 'Filter Coffee', 'Idli', 'Masala Dosa', 'Paneer Butter Masala',
      'Pongal', 'Sambar Rice', 'Chicken Curry', 'Curd Rice', 'Gulab Jamun', 'Medu Vada',
      'Pesarattu', 'Plain Dosa', 'Upma', 'Veg Thali',
    ];
    expect(globalSort).toHaveValue('popular-first');
    expect(names(globalMenu)).toEqual(initialNames);

    fireEvent.click(screen.getByRole('button', { name: 'View menu for Amma Kitchen' }));
    let restaurantMenu = screen.getByRole('region', { name: 'Menu for Amma Kitchen' });
    let restaurantSort = screen.getByRole('combobox', { name: 'Sort menu for Amma Kitchen' });
    expect(restaurantSort).toHaveValue('popular-first');
    expect(names(restaurantMenu)).toEqual(initialNames);
    expect(screen.getByRole('heading', { name: 'Amma Kitchen', level: 2 })
      .parentElement).toContainElement(restaurantSort);

    fireEvent.change(restaurantSort, { target: { value: 'price-low-to-high' } });
    expect(globalSort).toHaveValue('price-low-to-high');
    expect(restaurantSort).toHaveDisplayValue('Price: Low to high');
    expectPriceOrder(restaurantMenu, 'ascending');
    fireEvent.change(restaurantSort, { target: { value: 'price-high-to-low' } });
    expect(globalSort).toHaveValue('price-high-to-low');
    expect(restaurantSort).toHaveDisplayValue('Price: High to low');
    expectPriceOrder(restaurantMenu, 'descending');

    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    let restoredGlobalMenu = screen.getByRole('region', { name: 'Menu items' });
    expectPriceOrder(restoredGlobalMenu, 'descending');

    fireEvent.click(screen.getByRole('button', { name: 'View menu for Idli House' }));
    restaurantMenu = screen.getByRole('region', { name: 'Menu for Idli House' });
    restaurantSort = screen.getByRole('combobox', { name: 'Sort menu for Idli House' });
    expect(restaurantSort).toHaveValue('price-high-to-low');
    expectPriceOrder(restaurantMenu, 'descending');
    fireEvent.change(restaurantSort, { target: { value: 'price-low-to-high' } });
    expect(globalSort).toHaveValue('price-low-to-high');
    expectPriceOrder(restaurantMenu, 'ascending');

    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    restoredGlobalMenu = screen.getByRole('region', { name: 'Menu items' });
    expectPriceOrder(restoredGlobalMenu, 'ascending');
    fireEvent.change(globalSort, { target: { value: 'price-high-to-low' } });
    fireEvent.click(screen.getByRole('button', { name: 'View menu for Amma Kitchen' }));
    restaurantMenu = screen.getByRole('region', { name: 'Menu for Amma Kitchen' });
    restaurantSort = screen.getByRole('combobox', { name: 'Sort menu for Amma Kitchen' });
    expect(restaurantSort).toHaveValue('price-high-to-low');
    expectPriceOrder(restaurantMenu, 'descending');
    fireEvent.change(globalSort, { target: { value: 'regular-first' } });
    expect(restaurantSort).toHaveDisplayValue('Popularity: Regular first');
    expect(names(restaurantMenu)[0]).toBe('Chicken Curry');
    fireEvent.change(restaurantSort, { target: { value: 'popular-first' } });
    expect(globalSort).toHaveDisplayValue('Popularity: Popular first');
    expect(names(restaurantMenu)).toEqual(initialNames);
  });

  it('applies current search and dietary filters to the detail menu with shared sorting', () => {
    renderDiscovery();
    const search = screen.getByRole('searchbox');
    const dietaryFilter = screen.getByRole('combobox', { name: 'Filter menu items' });
    fireEvent.change(search, { target: { value: 'fictional' } });
    fireEvent.change(dietaryFilter, { target: { value: 'non-vegetarian' } });
    fireEvent.click(screen.getByRole('button', { name: 'View menu for Amma Kitchen' }));
    const chickenMenu = screen.getByRole('region', { name: 'Menu for Amma Kitchen' });
    const chickenSort = screen.getByRole('combobox', { name: 'Sort menu for Amma Kitchen' });
    for (const [value, expected] of [
      ['price-low-to-high', ['Chicken Curry', 'Chicken Biryani']],
      ['price-high-to-low', ['Chicken Biryani', 'Chicken Curry']],
    ] as const) {
      fireEvent.change(chickenSort, { target: { value } });
      expect(search).toHaveValue('fictional');
      expect(dietaryFilter).toHaveValue('non-vegetarian');
      expect(within(chickenMenu).getAllByRole('article').map((item) => item.getAttribute('aria-label')))
        .toEqual(expected.map((name) => `Menu item: ${name}`));
    }

    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    fireEvent.change(search, { target: { value: 'dosa' } });
    fireEvent.change(dietaryFilter, { target: { value: 'vegetarian' } });
    fireEvent.click(screen.getByRole('button', { name: 'View menu for Dosa Corner' }));
    const menu = screen.getByRole('region', { name: 'Menu for Dosa Corner' });
    const sort = screen.getByRole('combobox', { name: 'Sort menu for Dosa Corner' });

    for (const [value, expected] of [
      ['price-low-to-high', ['Plain Dosa', 'Masala Dosa']],
      ['price-high-to-low', ['Masala Dosa', 'Plain Dosa']],
    ] as const) {
      fireEvent.change(sort, { target: { value } });
      expect(search).toHaveValue('dosa');
      expect(dietaryFilter).toHaveValue('vegetarian');
      expect(screen.getByRole('combobox', { name: 'Sort menu items' })).toHaveValue(value);
      expect(within(menu).getAllByRole('article').map((item) => item.getAttribute('aria-label')))
        .toEqual(expected.map((name) => `Menu item: ${name}`));
    }
  });

  it('preserves search, filters, sorts, favorites, cart, and reactions across detail return and reopening', () => {
    renderDiscovery();
    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: 'dosa' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter menu items' }), {
      target: { value: 'vegetarian' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort restaurants' }), {
      target: { value: 'regular-first' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort menu items' }), {
      target: { value: 'price-low-to-high' },
    });

    const favorite = screen.getByRole('button', { name: 'Favorite Dosa Corner' });
    fireEvent.click(favorite);
    fireEvent.click(screen.getByRole('button', { name: 'View menu for Dosa Corner' }));

    const detail = screen.getByRole('region', { name: 'Menu for Dosa Corner' });
    const dosa = within(detail).getByRole('article', { name: 'Menu item: Masala Dosa' });
    fireEvent.click(within(dosa).getByRole('button', {
      name: 'Add to cart: Masala Dosa from Dosa Corner',
    }));
    fireEvent.click(within(dosa).getByRole('button', { name: 'Like' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort menu for Dosa Corner' }), {
      target: { value: 'price-high-to-low' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    expect(screen.getByRole('searchbox')).toHaveValue('dosa');
    expect(screen.getByRole('combobox', { name: 'Filter menu items' })).toHaveValue('vegetarian');
    expect(screen.getByRole('combobox', { name: 'Sort restaurants' })).toHaveValue('regular-first');
    expect(screen.getByRole('combobox', { name: 'Sort menu items' })).toHaveValue('price-high-to-low');
    expect(screen.getByRole('button', { name: 'Favorite Dosa Corner' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'View menu for Dosa Corner' })).toHaveFocus();
    expect(screen.getByRole('article', { name: 'Masala Dosa from Dosa Corner' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'View menu for Dosa Corner' }));
    const reopenedDosa = within(screen.getByRole('region', { name: 'Menu for Dosa Corner' }))
      .getByRole('article', { name: 'Menu item: Masala Dosa' });
    expect(screen.getByRole('combobox', { name: 'Sort menu for Dosa Corner' }))
      .toHaveValue('price-high-to-low');
    expect(within(reopenedDosa).getByRole('button', { name: 'Like' }))
      .toHaveAttribute('aria-pressed', 'true');
    expect(within(reopenedDosa).queryByRole('button', { name: 'Favorite Dosa Corner' }))
      .not.toBeInTheDocument();
  });

  it('falls back to the list heading when the originating restaurant button is filtered out', () => {
    renderDiscovery();
    fireEvent.click(screen.getByRole('button', { name: 'View menu for Amma Kitchen' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'no-such-result' } });
    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));

    expect(screen.getByRole('region', { name: 'Restaurants in Chennai' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Restaurants in Chennai' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'View menu for Amma Kitchen' }))
      .not.toBeInTheDocument();
  });

  it('recovers to the active list when the selected restaurant ID becomes stale', async () => {
    const catalog = getCatalog();
    const owner = createTestAppStateOwner('Chennai', 'Demo Visitor', catalog);
    render(<DiscoveryScreen owner={owner} />);
    fireEvent.click(screen.getByRole('button', { name: 'View menu for Amma Kitchen' }));

    owner.setCatalog({
      ...catalog,
      restaurants: catalog.restaurants.map((restaurant) =>
        restaurant.name === 'Amma Kitchen'
          ? { ...restaurant, id: 'retired-restaurant-id' }
          : restaurant,
      ),
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The selected restaurant is no longer available in this location.',
    );
    expect(screen.getByRole('region', { name: 'Restaurants in Chennai' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Restaurants in Chennai' })).toHaveFocus();
    expect(screen.queryByRole('region', { name: 'Menu for Amma Kitchen' })).not.toBeInTheDocument();
  });

  it('returns to the new city list and focuses its heading when the city changes in detail', () => {
    renderDiscovery();
    fireEvent.click(screen.getByRole('button', { name: 'View menu for Amma Kitchen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Selected sample city' }), {
      target: { value: 'Bengaluru' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(screen.getByRole('region', { name: 'Restaurants in Bengaluru' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Restaurants in Bengaluru' })).toHaveFocus();
    expect(screen.queryByRole('region', { name: 'Menu for Amma Kitchen' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'View menu for Amma Kitchen' }))
      .not.toBeInTheDocument();
  });

  it('shows the non-delivery status in the dedicated restaurant detail', () => {
    renderDiscovery();

    fireEvent.click(screen.getByRole('button', { name: 'View menu for Idli House' }));

    const restaurantMenu = screen.getByRole('region', {
      name: 'Menu for Idli House',
    });
    expect(within(restaurantMenu).getByText('Not delivering right now')).toBeInTheDocument();
  });

  it('returns type-labelled restaurant and menu matches for the selected location', () => {
    renderDiscovery();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Dosa' } });

    const restaurantRegion = screen.getByRole('region', { name: 'Restaurants in Chennai' });
    const menuRegion = screen.getByRole('region', { name: 'Menu items' });
    expect(within(restaurantRegion).getAllByRole('article')).toHaveLength(1);
    expect(within(restaurantRegion).getByText('Dosa Corner')).toBeInTheDocument();
    expect(within(restaurantRegion).getByText('Restaurant')).toBeInTheDocument();
    expect(within(menuRegion).getAllByRole('article')).toHaveLength(2);
    expect(within(menuRegion).getAllByText('Menu item')).toHaveLength(2);

    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'Amma Kitchen' },
    });
    expect(screen.getByRole('region', { name: 'Restaurants in Chennai' })).toBeInTheDocument();
  });

  it('filters and clears dietary preference and exposes price sorting', () => {
    renderDiscovery();

    const dietaryFilter = screen.getByRole('combobox', { name: 'Filter menu items' });
    const menuRegion = screen.getByRole('region', { name: 'Menu items' });
    fireEvent.change(dietaryFilter, { target: { value: 'non-vegetarian' } });
    expect(within(menuRegion).getAllByRole('article')).toHaveLength(2);
    expect(within(menuRegion).getByRole('article', { name: 'Menu item: Chicken Biryani' })).toBeInTheDocument();
    expect(within(menuRegion).getByRole('article', { name: 'Menu item: Chicken Curry' })).toBeInTheDocument();

    fireEvent.change(dietaryFilter, { target: { value: 'all' } });
    expect(within(menuRegion).getAllByRole('article')).toHaveLength(15);

    const menuSort = screen.getByRole('combobox', { name: 'Sort menu items' });
    fireEvent.change(menuSort, { target: { value: 'price-low-to-high' } });
    let items = within(menuRegion).getAllByRole('article');
    expect(items[0]).toHaveAccessibleName('Menu item: Filter Coffee');
    expect(items[items.length - 1]).toHaveAccessibleName('Menu item: Chicken Biryani');

    fireEvent.change(menuSort, { target: { value: 'price-high-to-low' } });
    items = within(menuRegion).getAllByRole('article');
    expect(items[0]).toHaveAccessibleName('Menu item: Chicken Biryani');
    expect(items[items.length - 1]).toHaveAccessibleName('Menu item: Filter Coffee');

    fireEvent.change(screen.getByRole('combobox', { name: 'Sort restaurants' }), {
      target: { value: 'regular-first' },
    });
    const restaurantRegion = screen.getByRole('region', { name: 'Restaurants in Chennai' });
    expect(
      within(restaurantRegion).getAllByRole('article')[0],
    ).toHaveAccessibleName('Restaurant: Andhra Ruchulu');
  });

  it('shows empty and recoverable error states for unmatched search and missing location data', () => {
    renderDiscovery();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'no-such-result' } });
    expect(
      within(screen.getByRole('region', { name: 'Restaurants and menus' })).getByRole('status'),
    ).toHaveTextContent(/no results found/i);

    const catalog = getCatalog();
    const missingLocationCatalog = {
      ...catalog,
      locations: catalog.locations.filter(({ city }) => city !== 'Chennai'),
    };
    renderDiscovery('Chennai', missingLocationCatalog);
    expect(screen.getByRole('alert')).toHaveTextContent(/catalog must contain exactly 10/i);
  });

  it('falls back accessibly when an approved image cannot be resolved or loaded', () => {
    const catalog = getCatalog();
    const { container } = render(
      <>
        <CatalogImage
          className="menu-item-image"
          imageRef={undefined}
          alt="Masala Dosa"
        />
        <CatalogImage
          className="menu-item-image"
          imageRef={catalog.menuItems[1].imageRef}
          alt="Paneer Butter Masala"
        />
        <CatalogImage
          className="restaurant-card-image"
          imageRef={catalog.restaurants[0].imageRef}
          alt=""
          decorative
        />
      </>,
    );

    expect(screen.getByRole('img', { name: 'Image unavailable: Masala Dosa' })).toBeInTheDocument();
    const paneerImage = screen.getByRole('img', { name: 'Paneer Butter Masala' });
    fireEvent.error(paneerImage);
    expect(
      screen.getByRole('img', { name: 'Image unavailable: Paneer Butter Masala' }),
    ).toBeInTheDocument();

    const restaurantImage = container.querySelector('img.restaurant-card-image');
    expect(restaurantImage).not.toBeNull();
    if (restaurantImage) {
      fireEvent.error(restaurantImage);
      const fallback = container.querySelector('.restaurant-card-image.catalog-image-fallback');
      expect(fallback).toHaveAttribute('aria-hidden', 'true');
      expect(fallback).toHaveTextContent('Image unavailable');
    }
  });
});
