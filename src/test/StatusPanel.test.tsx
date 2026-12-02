import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusPanel } from '../components/StatusPanel';

describe('StatusPanel', () => {
  it('announces empty and loading states politely', () => {
    const { rerender } = render(
      <StatusPanel kind="empty" title="No results" message="Try a different search." />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('No results');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'false');

    rerender(<StatusPanel kind="loading" title="Loading results" message="Please wait." />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Loading results');
    expect(document.querySelector('.status-spinner')).toBeInTheDocument();
  });

  it('announces errors assertively and keeps the recovery message visible', () => {
    render(
      <StatusPanel kind="error" title="Results unavailable" message="Please try again later." />,
    );

    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
    expect(screen.getByRole('alert')).toHaveTextContent('Results unavailable');
    expect(screen.getByRole('alert')).toHaveTextContent('Please try again later.');
  });
});
