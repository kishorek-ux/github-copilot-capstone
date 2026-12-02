import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import { DiscoveryScreen } from '../../features/discovery/DiscoveryScreen';
import { createTestAppStateOwner } from '../createTestAppStateOwner';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function renderDiscovery() {
  return render(<DiscoveryScreen owner={createTestAppStateOwner('Chennai', 'Cart Demo')} />);
}

function openRestaurantMenu(name: string) {
  fireEvent.click(screen.getByRole('button', { name: `View menu for ${name}` }));
  return screen.getByRole('region', { name: `Menu for ${name}` });
}

function getCartRegion() {
  return screen.getByRole('region', { name: 'Your cart' });
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('cart UI integration', () => {
  it('adds an available menu item, updates quantity and subtotal, and disables increase at six', () => {
    renderDiscovery();
    const menu = openRestaurantMenu('Amma Kitchen');
    const dosaCard = within(menu).getByRole('article', { name: 'Menu item: Masala Dosa' });

    fireEvent.click(
      within(dosaCard).getByRole('button', {
        name: 'Add to cart: Masala Dosa from Amma Kitchen',
      }),
    );

    const cart = getCartRegion();
    const cartLine = within(cart).getByRole('article', {
      name: 'Masala Dosa from Amma Kitchen',
    });
    const controls = within(cartLine).getByRole('group', {
      name: 'Quantity controls for Masala Dosa',
    });
    for (let quantity = 1; quantity < 6; quantity += 1) {
      fireEvent.click(
        within(controls).getByRole('button', {
          name: 'Increase Masala Dosa from Amma Kitchen',
        }),
      );
    }

    expect(within(cartLine).getByText('Quantity: 6')).toBeInTheDocument();
    expect(within(cartLine).getByText('Line total: ₹720')).toBeInTheDocument();
    expect(
      within(controls).getByRole('button', {
        name: 'Increase Masala Dosa from Amma Kitchen',
      }),
    ).toBeDisabled();
    expect(screen.getByRole('link', { name: 'View cart (6 items)' })).toBeInTheDocument();

    fireEvent.click(
      within(controls).getByRole('button', {
        name: 'Decrease Masala Dosa from Amma Kitchen',
      }),
    );
    expect(within(cartLine).getByText('Quantity: 5')).toBeInTheDocument();
    expect(
      within(controls).getByRole('button', {
        name: 'Increase Masala Dosa from Amma Kitchen',
      }),
    ).toBeEnabled();
    fireEvent.click(
      within(cartLine).getByRole('button', {
        name: 'Remove Masala Dosa from Amma Kitchen',
      }),
    );
    expect(within(cart).getByText('Your cart is empty')).toBeInTheDocument();

    const storedCart = JSON.parse(
      window.sessionStorage.getItem('mealmap:session:cart') ?? 'null',
    );
    expect(storedCart.data).toEqual([]);
  });

  it('schedules unavailable items with the chosen display-only label', () => {
    const catalog = getCatalog();
    const unavailableItem = catalog.menuItems.find(
      (item) => item.availability === 'unavailable',
    );
    if (!unavailableItem) {
      throw new Error('Expected at least one unavailable sample menu item.');
    }

    render(
      <DiscoveryScreen owner={createTestAppStateOwner('Chennai', 'Cart Demo', catalog)} />,
    );
    const menu = openRestaurantMenu('Amma Kitchen');
    const unavailableCard = within(menu).getByRole('article', {
      name: `Menu item: ${unavailableItem.name}`,
    });
    fireEvent.click(
      within(unavailableCard).getByRole('button', {
        name: `Schedule for tomorrow: ${unavailableItem.name} from Amma Kitchen`,
      }),
    );

    const cart = getCartRegion();
    const cartLine = within(cart).getByRole('article', {
      name: `${unavailableItem.name} from Amma Kitchen`,
    });
    expect(within(cartLine).getByText(/Scheduled for Available tomorrow/)).toHaveTextContent(
      'display only; no fulfillment is arranged',
    );

    const storedCart = JSON.parse(
      window.sessionStorage.getItem('mealmap:session:cart') ?? 'null',
    );
    expect(storedCart.data[0].scheduledFor).toBe('Available tomorrow');
  });

  it('supports multiple restaurant groups and keeps non-delivering totals out of checkout eligibility', () => {
    renderDiscovery();

    let menu = openRestaurantMenu('Amma Kitchen');
    fireEvent.click(
      within(within(menu).getByRole('article', { name: 'Menu item: Masala Dosa' })).getByRole(
        'button',
        { name: 'Add to cart: Masala Dosa from Amma Kitchen' },
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    menu = openRestaurantMenu('Dosa Corner');
    fireEvent.click(
      within(within(menu).getByRole('article', { name: 'Menu item: Masala Dosa' })).getByRole(
        'button',
        { name: 'Add to cart: Masala Dosa from Dosa Corner' },
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    menu = openRestaurantMenu('Idli House');
    fireEvent.click(
      within(within(menu).getByRole('article', { name: 'Menu item: Masala Dosa' })).getByRole(
        'button',
        { name: 'Add to cart: Masala Dosa from Idli House' },
      ),
    );

    const cart = getCartRegion();
    expect(within(cart).getAllByRole('region')).toHaveLength(3);
    expect(within(cart).getByText('Eligible subtotal: ₹240')).toBeInTheDocument();
    expect(
      within(cart).getByText('Blocked items (not included in eligible subtotal): ₹120'),
    ).toBeInTheDocument();
    expect(
      within(cart).getByText('Not delivering right now. These items cannot be checked out.'),
    ).toBeInTheDocument();
    expect(
      within(cart).getByRole('button', { name: 'Continue to checkout' }),
    ).toBeInTheDocument();
  });

  it('removes a line when decreased at one and offers a route back from an empty cart', () => {
    renderDiscovery();
    const menu = openRestaurantMenu('Amma Kitchen');
    const dosaCard = within(menu).getByRole('article', { name: 'Menu item: Masala Dosa' });
    fireEvent.click(
      within(dosaCard).getByRole('button', {
        name: 'Add to cart: Masala Dosa from Amma Kitchen',
      }),
    );

    const cart = getCartRegion();
    const cartLine = within(cart).getByRole('article', {
      name: 'Masala Dosa from Amma Kitchen',
    });
    fireEvent.click(
      within(cartLine).getByRole('button', {
        name: 'Decrease Masala Dosa from Amma Kitchen',
      }),
    );

    expect(within(cart).getByText('Your cart is empty')).toBeInTheDocument();
    expect(
      within(cart).getByRole('link', { name: 'Browse restaurants and menus' }),
    ).toHaveAttribute('href', '#overview');
    expect(
      within(dosaCard).queryByRole('button', {
        name: 'Decrease Masala Dosa from Amma Kitchen',
      }),
    ).not.toBeInTheDocument();
    expect(within(cart).getByText('Cart updated.')).toBeInTheDocument();
  });

  it('recovers malformed cart storage visibly and starts with an empty cart', () => {
    window.sessionStorage.setItem('mealmap:session:cart', '{broken');
    renderDiscovery();

    const cart = getCartRegion();
    expect(cart).toHaveTextContent(
      'Saved cart data could not be read, so your cart starts empty.',
    );
    expect(within(cart).getByText('Your cart is empty')).toBeInTheDocument();
  });
});
