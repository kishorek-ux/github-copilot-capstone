import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadLocalCatalog } from '../../domain/catalog';
import type { Catalog } from '../../domain/catalog';
import { createCheckoutCommandHandler } from '../../domain/checkout';
import { createCityConfirmCommandHandler } from '../../features/profile/cityConfirmCommand';
import { DiscoveryScreen } from '../../features/discovery/DiscoveryScreen';
import { createAppStateOwner } from '../../state/appStateOwner';
import { createSessionStore } from '../../state/sessionStore';

function getCatalog(): Catalog {
  const result = loadLocalCatalog();
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function createOwner(catalog = getCatalog()) {
  const owner = createAppStateOwner({
    catalog,
    store: createSessionStore(() => window.sessionStorage),
    commandHandlers: {
      cityConfirm: createCityConfirmCommandHandler(),
      checkout: createCheckoutCommandHandler(),
    },
  });
  const saved = owner.setProfile({
    displayName: 'Profile Demo',
    selectedCity: 'Chennai',
  });
  if (!saved.accepted) {
    throw new Error(saved.message ?? 'Could not seed profile state.');
  }
  return owner;
}

function getLines(restaurantIds = ['restaurant-001', 'restaurant-003']) {
  return restaurantIds.map((restaurantId) => ({
    restaurantId,
    offeringId: 'masala-dosa',
    quantity: 1,
  }));
}

function openProfileEditor() {
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
  return screen.getByRole('region', { name: 'Edit demo profile' });
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('editable demo profile and D21 city changes', () => {
  it('exposes only the permitted fictional profile fields and saves edits to the session', () => {
    const owner = createOwner();
    render(<DiscoveryScreen owner={owner} />);
    const editor = openProfileEditor();

    expect(within(editor).getByRole('textbox', { name: 'Fictional display name' })).toBeInTheDocument();
    expect(within(editor).getByRole('combobox', { name: 'Selected sample city' })).toBeInTheDocument();
    expect(within(editor).getByRole('combobox', { name: 'Optional dietary preference' })).toBeInTheDocument();
    expect(within(editor).queryByLabelText(/email|phone|password|real name|address/i)).not.toBeInTheDocument();

    fireEvent.change(within(editor).getByRole('textbox', { name: 'Fictional display name' }), {
      target: { value: '  Updated Demo  ' },
    });
    fireEvent.change(within(editor).getByRole('combobox', { name: 'Optional dietary preference' }), {
      target: { value: 'vegetarian' },
    });
    fireEvent.click(within(editor).getByRole('button', { name: 'Save profile' }));

    expect(owner.getState().profile).toEqual({
      displayName: 'Updated Demo',
      selectedCity: 'Chennai',
      dietaryPreference: 'vegetarian',
    });
    const savedProfile = JSON.parse(
      window.sessionStorage.getItem('mealmap:session:profile') ?? 'null',
    );
    expect(savedProfile.data).toEqual(owner.getState().profile);
    expect(Object.keys(savedProfile.data).sort()).toEqual(
      ['dietaryPreference', 'displayName', 'selectedCity'].sort(),
    );
  });

  it('cancels a nonempty-cart city change without changing profile, city, cart, or address draft', () => {
    const owner = createOwner();
    owner.setCart(getLines());
    owner.setCheckoutAddressDraft({
      houseOrBuilding: 'Fictional building',
      streetOrLocality: 'Sample locality',
    });
    render(<DiscoveryScreen owner={owner} />);

    const editor = openProfileEditor();
    fireEvent.change(within(editor).getByRole('combobox', { name: 'Selected sample city' }), {
      target: { value: 'Bengaluru' },
    });
    fireEvent.click(within(editor).getByRole('button', { name: 'Save profile' }));

    const prompt = within(editor).getByRole('region', { name: 'Change sample city to Bengaluru?' });
    expect(within(prompt).getByText(/1 × Masala Dosa from Amma Kitchen/)).toBeInTheDocument();
    expect(within(prompt).getByText(/1 × Masala Dosa from Dosa Corner/)).toBeInTheDocument();
    fireEvent.click(within(prompt).getByRole('button', { name: 'Cancel city change' }));

    expect(owner.getState()).toMatchObject({
      profile: { displayName: 'Profile Demo', selectedCity: 'Chennai' },
      activeCity: 'Chennai',
      cart: getLines(),
      checkoutAddressDraft: {
        houseOrBuilding: 'Fictional building',
        streetOrLocality: 'Sample locality',
      },
    });
    expect(screen.getByRole('region', { name: 'Restaurants in Chennai' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('mealmap:session:cart')).not.toBeNull();
  });

  it('re-prompts for a changed latest cart and atomically clears it and the draft on confirmation', () => {
    const catalog = getCatalog();
    const owner = createOwner(catalog);
    const originalCart = getLines();
    owner.setCart(originalCart);
    owner.setCheckoutAddressDraft({
      houseOrBuilding: 'Fictional building',
      streetOrLocality: 'Sample locality',
    });
    render(<DiscoveryScreen owner={owner} />);

    const editor = openProfileEditor();
    fireEvent.change(within(editor).getByRole('combobox', { name: 'Selected sample city' }), {
      target: { value: 'Bengaluru' },
    });
    fireEvent.change(within(editor).getByRole('textbox', { name: 'Fictional display name' }), {
      target: { value: 'City Change Demo' },
    });
    fireEvent.click(within(editor).getByRole('button', { name: 'Save profile' }));

    const latestCart = [
      { restaurantId: 'restaurant-001', offeringId: 'masala-dosa', quantity: 3 },
    ];
    owner.setCart(latestCart);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm city change and clear cart' }));

    expect(screen.getByText('Your cart changed. Review the current cart and confirm again.'))
      .toBeInTheDocument();
    const refreshedPrompt = screen.getByRole('region', {
      name: 'Change sample city to Bengaluru?',
    });
    expect(within(refreshedPrompt).getByText(/3 × Masala Dosa from Amma Kitchen/)).toBeInTheDocument();
    expect(owner.getState().activeCity).toBe('Chennai');
    expect(owner.getState().cart).toEqual(latestCart);
    expect(owner.getState().checkoutAddressDraft?.houseOrBuilding).toBe('Fictional building');

    fireEvent.click(within(refreshedPrompt).getByRole('button', {
      name: 'Confirm city change and clear cart',
    }));

    expect(owner.getState()).toMatchObject({
      profile: { displayName: 'City Change Demo', selectedCity: 'Bengaluru' },
      activeCity: 'Bengaluru',
      cart: [],
      checkoutAddressDraft: null,
    });
    expect(screen.getByRole('region', { name: 'Restaurants in Bengaluru' })).toBeInTheDocument();
    expect(JSON.parse(window.sessionStorage.getItem('mealmap:session:cart') ?? 'null').data).toEqual([]);
    expect(window.sessionStorage.getItem('mealmap:session:checkoutAddressDraft')).toBeNull();
  });

  it('applies an empty-cart city change immediately and clears the address draft', () => {
    const owner = createOwner();
    owner.setCheckoutAddressDraft({
      houseOrBuilding: 'Fictional building',
      streetOrLocality: 'Sample locality',
    });
    render(<DiscoveryScreen owner={owner} />);

    const editor = openProfileEditor();
    fireEvent.change(within(editor).getByRole('combobox', { name: 'Selected sample city' }), {
      target: { value: 'Kochi' },
    });
    fireEvent.click(within(editor).getByRole('button', { name: 'Save profile' }));

    expect(screen.queryByRole('region', { name: 'Change sample city to Kochi?' })).not.toBeInTheDocument();
    expect(owner.getState()).toMatchObject({
      profile: { selectedCity: 'Kochi' },
      activeCity: 'Kochi',
      cart: [],
      checkoutAddressDraft: null,
    });
    expect(screen.getByRole('region', { name: 'Restaurants in Kochi' })).toBeInTheDocument();
  });

  it('rejects cross-city cart lines and removes stale ones during session hydration', () => {
    const catalog = getCatalog();
    const owner = createOwner(catalog);
    const before = owner.getState();

    expect(owner.setCart([
      { restaurantId: 'restaurant-011', offeringId: 'masala-dosa', quantity: 1 },
    ])).toMatchObject({ accepted: false, changed: false });
    expect(owner.getState()).toEqual(before);

    const store = createSessionStore(() => window.sessionStorage);
    store.write('profile', { displayName: 'Stored Demo', selectedCity: 'Chennai' });
    store.write('cart', [
      { restaurantId: 'restaurant-011', offeringId: 'masala-dosa', quantity: 2 },
    ]);
    const hydratedOwner = createAppStateOwner({
      store,
      catalog,
      commandHandlers: { cityConfirm: createCityConfirmCommandHandler() },
    });
    expect(hydratedOwner.getState().cart).toEqual([]);
    expect(JSON.parse(window.sessionStorage.getItem('mealmap:session:cart') ?? 'null').data).toEqual([]);
  });
});
