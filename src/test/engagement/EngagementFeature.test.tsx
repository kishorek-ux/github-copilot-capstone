import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiscoveryScreen } from '../../features/discovery/DiscoveryScreen';
import { sessionStore } from '../../state/sessionStore';
import { createTestAppStateOwner } from '../createTestAppStateOwner';

function renderDiscovery() {
  return render(<DiscoveryScreen owner={createTestAppStateOwner('Chennai', 'Engagement Demo')} />);
}

const navigatorDescriptors = {
  share: Object.getOwnPropertyDescriptor(navigator, 'share'),
  clipboard: Object.getOwnPropertyDescriptor(navigator, 'clipboard'),
};

function restoreNavigatorProperty(
  property: 'share' | 'clipboard',
  descriptor: PropertyDescriptor | undefined,
) {
  if (descriptor) {
    Object.defineProperty(navigator, property, descriptor);
  } else {
    Reflect.deleteProperty(navigator, property);
  }
}

beforeEach(() => {
  window.sessionStorage.clear();
  sessionStore.write('likes', {});
  sessionStore.write('feedback', {});
});

afterEach(() => {
  restoreNavigatorProperty('share', navigatorDescriptors.share);
  restoreNavigatorProperty('clipboard', navigatorDescriptors.clipboard);
  vi.restoreAllMocks();
});

describe('session engagement UI', () => {
  it('supports changing and clearing reactions and saves a 1–5 star rating with an optional comment', () => {
    renderDiscovery();
    const item = screen.getByRole('article', { name: 'Menu item: Masala Dosa' });

    const like = within(item).getByRole('button', { name: 'Like' });
    const dislike = within(item).getByRole('button', { name: 'Dislike' });
    const clear = within(item).getByRole('button', { name: 'Clear reaction' });
    fireEvent.click(like);
    expect(like).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(dislike);
    expect(dislike).toHaveAttribute('aria-pressed', 'true');
    expect(like).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(clear);
    expect(clear).toHaveAttribute('aria-pressed', 'true');
    expect(sessionStore.read('likes').value).toMatchObject({
      'masala-dosa': 'cleared',
    });

    fireEvent.click(
      within(item).getByText('Rate or leave feedback for Masala Dosa'),
    );
    fireEvent.click(within(item).getByRole('radio', { name: '5 stars' }));
    fireEvent.change(within(item).getByLabelText('Optional comment'), {
      target: { value: '<script>fictional comment</script>' },
    });
    fireEvent.click(
      within(item).getByRole('button', { name: 'Save feedback for Masala Dosa' }),
    );

    expect(sessionStore.read('feedback').value['masala-dosa']).toEqual({
      rating: 5,
      comment: '<script>fictional comment</script>',
    });
    expect(
      within(item).getByText('Saved rating: 5 of 5 stars · <script>fictional comment</script>'),
    ).toBeInTheDocument();
    expect(item.querySelector('script')).toBeNull();
  });

  it('requires a rating but allows feedback without a comment', () => {
    renderDiscovery();
    const item = screen.getByRole('article', { name: 'Menu item: Masala Dosa' });
    fireEvent.click(
      within(item).getByText('Rate or leave feedback for Masala Dosa'),
    );
    fireEvent.click(
      within(item).getByRole('button', { name: 'Save feedback for Masala Dosa' }),
    );
    expect(within(item).getByRole('alert')).toHaveTextContent(
      'Choose a rating from 1 to 5 stars.',
    );
    expect(sessionStore.read('feedback').value['masala-dosa']).toBeUndefined();

    fireEvent.click(within(item).getByRole('radio', { name: '3 stars' }));
    fireEvent.click(
      within(item).getByRole('button', { name: 'Save feedback for Masala Dosa' }),
    );
    expect(sessionStore.read('feedback').value['masala-dosa']).toEqual({
      rating: 3,
    });
  });

  it('invokes Web Share for a menu item and uses clipboard copy when Web Share is unavailable', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    renderDiscovery();
    const item = screen.getByRole('article', { name: 'Menu item: Masala Dosa' });
    fireEvent.click(within(item).getByRole('button', { name: 'Share Masala Dosa' }));
    expect(await within(item).findByText('Share sheet opened.')).toBeInTheDocument();
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Masala Dosa',
        text: expect.stringContaining('MealMap fictional menu item: Masala Dosa.'),
        url: expect.any(String),
      }),
    );

    const copyText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: copyText },
    });
    const copiedItem = screen.getByRole('article', { name: 'Menu item: Idli' });
    fireEvent.click(
      within(copiedItem).getByRole('button', { name: 'Share Idli' }),
    );
    expect(
      await within(copiedItem).findByText('Shareable text and link copied.'),
    ).toBeInTheDocument();
    expect(copyText).toHaveBeenCalledWith(
      expect.stringContaining('MealMap fictional menu item: Idli.'),
    );
  });

  it('shows an error when the browser denies clipboard access', async () => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) },
    });
    renderDiscovery();
    const item = screen.getByRole('article', { name: 'Menu item: Masala Dosa' });
    fireEvent.click(within(item).getByRole('button', { name: 'Share Masala Dosa' }));
    expect(
      await within(item).findByRole('alert'),
    ).toHaveTextContent('Could not copy share details.');
  });
});
