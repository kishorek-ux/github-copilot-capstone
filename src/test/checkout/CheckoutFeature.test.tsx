import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import { createCheckoutCommandHandler } from '../../domain/checkout';
import { DiscoveryScreen } from '../../features/discovery/DiscoveryScreen';
import { CheckoutPanel } from '../../features/checkout/CheckoutPanel';
import { createAppStateOwner } from '../../state/appStateOwner';
import { createSessionStore } from '../../state/sessionStore';
import { createTestAppStateOwner } from '../createTestAppStateOwner';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function addMasalaDosa(restaurantName: string) {
  fireEvent.click(
    screen.getByRole('button', { name: `View menu for ${restaurantName}` }),
  );
  const menu = screen.getByRole('region', { name: `Menu for ${restaurantName}` });
  fireEvent.click(
    within(
      within(menu).getByRole('article', { name: 'Menu item: Masala Dosa' }),
    ).getByRole('button', {
      name: `Add to cart: Masala Dosa from ${restaurantName}`,
    }),
  );
}

function readStoredData(key: 'cart' | 'orders') {
  const envelope = window.sessionStorage.getItem(`mealmap:session:${key}`);
  return envelope ? JSON.parse(envelope).data : null;
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('checkout UI', () => {
  it('shows a review message and requires a new outcome when canonical cart changes', () => {
    const catalog = getCatalog();
    const amma = catalog.restaurants.find((restaurant) => restaurant.name === 'Amma Kitchen');
    const dosa = catalog.menuItems.find((item) => item.name === 'Masala Dosa');
    if (!amma || !dosa) {
      throw new Error('Expected the Chennai checkout fixtures.');
    }

    const owner = createAppStateOwner({
      store: createSessionStore(() => undefined),
      catalog,
      commandHandlers: { checkout: createCheckoutCommandHandler() },
    });
    owner.setProfile({ displayName: 'Checkout Demo', selectedCity: 'Chennai' });
    owner.setCart([{ restaurantId: amma.id, offeringId: dosa.id, quantity: 1 }]);

    render(<CheckoutPanel owner={owner} onBack={() => undefined} />);
    const checkout = screen.getByRole('region', { name: 'Review your order' });
    fireEvent.change(
      within(checkout).getByRole('textbox', { name: 'Fictional house/building' }),
      { target: { value: 'Demo Building' } },
    );
    fireEvent.change(
      within(checkout).getByRole('textbox', { name: 'Fictional street/locality' }),
      { target: { value: 'Sample Locality' } },
    );
    fireEvent.click(within(checkout).getByRole('radio', { name: 'Success' }));

    act(() => {
      owner.setCart([{ restaurantId: amma.id, offeringId: dosa.id, quantity: 2 }]);
    });

    expect(within(checkout).getByRole('status')).toHaveTextContent(
      'Checkout details changed. Review the updated items and charges before choosing an outcome again.',
    );
    expect(within(checkout).getByRole('radio', { name: 'Success' })).not.toBeChecked();
    expect(owner.getState().orders).toHaveLength(0);

    fireEvent.click(within(checkout).getByRole('radio', { name: 'Success' }));
    fireEvent.click(
      within(checkout).getByRole('button', { name: 'Submit simulated outcome' }),
    );

    expect(within(checkout).getByRole('heading', { name: 'Simulated order confirmed' }))
      .toBeInTheDocument();
    expect(owner.getState().orders[0].lines).toEqual([
      { restaurantId: amma.id, offeringId: dosa.id, quantity: 2 },
    ]);
  });

  it('shows the display-only scheduled label in the checkout review', () => {
    const catalog = getCatalog();
    const unavailableItem = catalog.menuItems.find(
      (item) => item.availability === 'unavailable',
    );
    if (!unavailableItem) {
      throw new Error('Expected an unavailable sample menu item.');
    }

    render(
      <DiscoveryScreen owner={createTestAppStateOwner('Chennai', 'Checkout Demo', catalog)} />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'View menu for Amma Kitchen' }),
    );
    const menu = screen.getByRole('region', { name: 'Menu for Amma Kitchen' });
    fireEvent.click(
      within(
        within(menu).getByRole('article', {
          name: `Menu item: ${unavailableItem.name}`,
        }),
      ).getByRole('button', {
        name: `Schedule for tomorrow: ${unavailableItem.name} from Amma Kitchen`,
      }),
    );

    const cart = screen.getByRole('region', { name: 'Your cart' });
    fireEvent.click(
      within(cart).getByRole('button', { name: 'Continue to checkout' }),
    );

    const checkout = screen.getByRole('region', { name: 'Review your order' });
    expect(
      within(checkout).getByText(
        /Scheduled for Available tomorrow \(display only; no fulfillment is arranged\)/,
      ),
    ).toBeInTheDocument();
  });

  it('shows separate charges and preserves cart/order state on failure, then orders eligible items on success', () => {
    render(
      <DiscoveryScreen owner={createTestAppStateOwner('Chennai', 'Checkout Demo')} />,
    );
    addMasalaDosa('Amma Kitchen');
    fireEvent.click(screen.getByRole('button', { name: 'Back to restaurants' }));
    addMasalaDosa('Idli House');

    const cart = screen.getByRole('region', { name: 'Your cart' });
    fireEvent.click(
      within(cart).getByRole('button', { name: 'Continue to checkout' }),
    );

    const checkout = screen.getByRole('region', { name: 'Review your order' });
    expect(within(checkout).getByText('Selected sample city: Chennai')).toBeInTheDocument();
    expect(within(checkout).getByText('Item subtotal')).toBeInTheDocument();
    expect(within(checkout).getAllByText('₹120.00')).toHaveLength(2);
    expect(within(checkout).getByText('Delivery fee (1%)')).toBeInTheDocument();
    expect(within(checkout).getByText('₹1.20')).toBeInTheDocument();
    expect(within(checkout).getByText('Tax (2.5%)')).toBeInTheDocument();
    expect(within(checkout).getByText('₹3.00')).toBeInTheDocument();
    expect(within(checkout).getByText('Final total')).toBeInTheDocument();
    expect(within(checkout).getByText('₹124.20')).toBeInTheDocument();
    expect(
      within(checkout).getByText(/Do not enter a real address/i),
    ).toBeInTheDocument();
    expect(within(checkout).getByText(/never transmitted/i)).toBeInTheDocument();

    fireEvent.click(
      within(checkout).getByRole('button', { name: 'Submit simulated outcome' }),
    );
    expect(within(checkout).getByRole('alert')).toHaveTextContent(
      'Enter fictional house/building and street/locality values to continue.',
    );

    fireEvent.change(
      within(checkout).getByRole('textbox', { name: 'Fictional house/building' }),
      { target: { value: '  Demo Building 12  ' } },
    );
    fireEvent.change(
      within(checkout).getByRole('textbox', { name: 'Fictional street/locality' }),
      { target: { value: '  Sample Locality  ' } },
    );
    fireEvent.click(within(checkout).getByRole('radio', { name: 'Failure' }));
    fireEvent.click(
      within(checkout).getByRole('button', { name: 'Submit simulated outcome' }),
    );

    expect(within(checkout).getByRole('alert')).toHaveTextContent(
      'Payment failed. Your cart is unchanged. You can try again.',
    );
    expect(readStoredData('cart')).toHaveLength(2);
    expect(readStoredData('orders')).toBeNull();
    expect(window.sessionStorage.getItem('mealmap:session:orders')).toBeNull();

    fireEvent.click(within(checkout).getByRole('radio', { name: 'Success' }));
    fireEvent.click(
      within(checkout).getByRole('button', { name: 'Submit simulated outcome' }),
    );

    expect(within(checkout).getByRole('heading', { name: 'Simulated order confirmed' }))
      .toBeInTheDocument();
    const orders = readStoredData('orders');
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({
      simulated: true,
      lines: [
        {
          restaurantId: expect.any(String),
          offeringId: expect.any(String),
          quantity: 1,
        },
      ],
      address: {
        houseOrBuilding: 'Demo Building 12',
        streetOrLocality: 'Sample Locality',
        city: 'Chennai',
      },
      subtotalPaise: 12_000,
      deliveryFeePaise: 120,
      taxPaise: 300,
      totalPaise: 12_420,
    });
    expect(readStoredData('cart')).toEqual([
      expect.objectContaining({ quantity: 1 }),
    ]);

    fireEvent.click(within(checkout).getByRole('button', { name: 'Back to cart' }));
    const updatedCart = screen.getByRole('region', { name: 'Your cart' });
    expect(within(updatedCart).getByText('Idli House')).toBeInTheDocument();
    expect(
      within(updatedCart).queryByRole('button', { name: 'Continue to checkout' }),
    ).not.toBeInTheDocument();
  });
});
