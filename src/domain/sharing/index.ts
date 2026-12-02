export interface SharePayload {
  title: string;
  text: string;
  url: string;
}

export interface ShareCapabilities {
  share?: (payload: SharePayload) => Promise<void>;
  copyText?: (text: string) => Promise<void>;
}

export type ShareActionResult =
  | { success: true; method: 'share' | 'copy'; message: string }
  | { success: false; message: string };

export async function shareWithFallback(
  payload: SharePayload,
  capabilities: ShareCapabilities,
): Promise<ShareActionResult> {
  if (capabilities.share) {
    try {
      await capabilities.share(payload);
      return {
        success: true,
        method: 'share',
        message: 'Share sheet opened.',
      };
    } catch {
      return {
        success: false,
        message: 'Sharing was cancelled or could not be completed. You can try again.',
      };
    }
  }

  if (!capabilities.copyText) {
    return {
      success: false,
      message: 'Sharing and clipboard copying are unavailable in this browser.',
    };
  }

  try {
    await capabilities.copyText(`${payload.text}\n${payload.url}`);
    return {
      success: true,
      method: 'copy',
      message: 'Shareable text and link copied.',
    };
  } catch {
    return {
      success: false,
      message: 'Could not copy share details. Check clipboard permission and try again.',
    };
  }
}
