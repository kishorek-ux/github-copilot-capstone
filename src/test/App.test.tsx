import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('MealMap app shell', () => {
  it('renders the branded demo welcome and visible session information', () => {
    const { container } = render(<App />);

    expect(screen.getByRole('heading', { name: 'Welcome to MealMap' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue as demo' })).toBeInTheDocument();
    expect(screen.getByText(/no sign-in or real personal details/i)).toBeInTheDocument();
    expect(screen.getByText(/current browser session only/i)).toBeInTheDocument();
    expect(document.title).toBe('MealMap | Demo food-delivery simulation');
    expect(container.querySelectorAll('img')).toHaveLength(2);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign in|log in|create account/i })).not.toBeInTheDocument();
  });

  it('provides in-page navigation and a keyboard skip link', () => {
    render(<App />);

    const navigation = screen.getByRole('navigation', { name: 'Primary navigation' });
    const welcomeLink = within(navigation).getByRole('link', { name: 'MealMap' });
    const detailsLink = within(navigation).getByRole('link', { name: 'Demo details' });

    expect(welcomeLink).toHaveAttribute('href', '#overview');
    expect(document.querySelector(welcomeLink.getAttribute('href')!)).toBeInTheDocument();
    expect(detailsLink).toHaveAttribute('href', '#demo-details');
    expect(document.querySelector(detailsLink.getAttribute('href')!)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
  });
});
