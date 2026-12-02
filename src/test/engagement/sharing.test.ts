import { describe, expect, it, vi } from 'vitest';
import { shareWithFallback } from '../../domain/sharing';

const payload = {
  title: 'Masala Dosa',
  text: 'MealMap fictional menu item: Masala Dosa.',
  url: 'http://localhost/',
};

describe('shareWithFallback', () => {
  it('uses Web Share when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const copyText = vi.fn().mockResolvedValue(undefined);

    await expect(
      shareWithFallback(payload, { share, copyText }),
    ).resolves.toEqual({
      success: true,
      method: 'share',
      message: 'Share sheet opened.',
    });
    expect(share).toHaveBeenCalledWith(payload);
    expect(copyText).not.toHaveBeenCalled();
  });

  it('copies share text and link when Web Share is unavailable', async () => {
    const copyText = vi.fn().mockResolvedValue(undefined);

    await expect(
      shareWithFallback(payload, { copyText }),
    ).resolves.toEqual({
      success: true,
      method: 'copy',
      message: 'Shareable text and link copied.',
    });
    expect(copyText).toHaveBeenCalledWith(
      'MealMap fictional menu item: Masala Dosa.\nhttp://localhost/',
    );
  });

  it('shows a visible error when sharing is denied or clipboard access fails', async () => {
    const copyText = vi.fn().mockResolvedValue(undefined);
    const deniedShare = vi.fn().mockRejectedValue(new Error('Permission denied'));
    const failedCopy = vi.fn().mockRejectedValue(new Error('Clipboard denied'));

    await expect(
      shareWithFallback(payload, { share: deniedShare, copyText }),
    ).resolves.toEqual({
      success: false,
      message: 'Sharing was cancelled or could not be completed. You can try again.',
    });
    expect(copyText).not.toHaveBeenCalled();

    await expect(
      shareWithFallback(payload, { copyText: failedCopy }),
    ).resolves.toEqual({
      success: false,
      message: 'Could not copy share details. Check clipboard permission and try again.',
    });
  });

  it('reports when neither sharing nor clipboard copy is available', async () => {
    await expect(shareWithFallback(payload, {})).resolves.toEqual({
      success: false,
      message: 'Sharing and clipboard copying are unavailable in this browser.',
    });
  });
});
