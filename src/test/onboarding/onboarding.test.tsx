import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../../App';

const expectedCities = [
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Kochi',
  'Thiruvananthapuram',
  'Coimbatore',
  'Madurai',
  'Mysuru',
  'Visakhapatnam',
  'Vijayawada',
];

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

function openNameEntry() {
  fireEvent.click(screen.getByRole('button', { name: 'Continue as demo' }));
}

describe('demo onboarding', () => {
  it('requires a nonblank fictional name and does not request account credentials', () => {
    render(<App />);
    openNameEntry();

    const nameInput = screen.getByRole('textbox', { name: 'Fictional demo name' });
    expect(screen.queryByLabelText(/email|phone|password/i)).not.toBeInTheDocument();
    fireEvent.change(nameInput, { target: { value: '   \t  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to location selection' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a fictional demo name to continue.',
    );
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('heading', { name: 'Where would you like to browse?' })).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('mealmap:session:profile')).toBeNull();
  });

  it('trims a valid name, requires one of the ten catalog locations, and saves the session profile', () => {
    render(<App />);
    openNameEntry();

    fireEvent.change(screen.getByRole('textbox', { name: 'Fictional demo name' }), {
      target: { value: '  Demo Visitor  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to location selection' }));

    expect(screen.getByRole('heading', { name: 'Where would you like to browse?' })).toBeInTheDocument();
    const locationForm = screen.getByRole('group', { name: 'Sample locations' });
    const radios = within(locationForm).getAllByRole<HTMLInputElement>('radio');
    expect(radios.map((radio) => radio.value)).toEqual(expectedCities);

    const continueButton = screen.getByRole('button', {
      name: 'Continue with this location',
    });
    expect(continueButton).toBeDisabled();
    expect(window.sessionStorage.getItem('mealmap:session:profile')).toBeNull();

    fireEvent.click(screen.getByRole('radio', { name: 'Chennai (TN)' }));
    expect(continueButton).toBeEnabled();
    fireEvent.click(continueButton);

    expect(screen.getByRole('heading', { name: 'Restaurants and menus' })).toBeInTheDocument();
    expect(screen.getByText(/Welcome,.*Demo Visitor/)).toBeInTheDocument();
    expect(screen.getByText('Your location: Chennai')).toBeInTheDocument();
    expect(JSON.parse(window.sessionStorage.getItem('mealmap:session:profile') ?? 'null')).toMatchObject({
      domain: 'profile',
      version: 1,
      data: { displayName: 'Demo Visitor', selectedCity: 'Chennai' },
    });
    expect(window.localStorage.length).toBe(0);
  });
});
