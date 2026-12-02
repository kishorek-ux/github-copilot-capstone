import { useEffect, useState } from 'react';
import type { CartResult } from '../../domain/cart';
import type {
  CartLine,
  RecoveryNotice,
} from '../../state/sessionStore';
import { sessionStore } from '../../state/sessionStore';
import type { AppStateOwner } from '../../state/appStateOwner';

export type CartFeedback = {
  kind: 'status' | 'error';
  message: string;
};

function getRecoveryMessage(notice: RecoveryNotice | null): string | null {
  switch (notice) {
    case 'malformed':
    case 'incompatible-version':
      return 'Saved cart data could not be read, so your cart starts empty.';
    case 'storage-unavailable':
      return 'Session storage is unavailable. Your cart will last only while this page remains open.';
    case 'missing':
    case 'invalid-write':
    case null:
      return null;
  }
}

export function useSessionCart(owner: AppStateOwner) {
  const [cartState, setCartState] = useState(() => {
    const result = sessionStore.read('cart');
    return {
      lines: owner.getState().cart,
      recoveryMessage: getRecoveryMessage(result.notice),
    };
  });
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);

  useEffect(
    () =>
      owner.subscribe((state) => {
        setCartState((current) => ({
          ...current,
          lines: state.cart,
        }));
      }),
    [owner],
  );

  function applyCartOperation(result: CartResult<CartLine[]>): boolean {
    if (!result.success) {
      setFeedback({ kind: 'error', message: result.error.message });
      return false;
    }

    const update = owner.setCart(result.value);
    if (!update.accepted) {
      setFeedback({
        kind: 'error',
        message: 'Your cart change could not be saved. Please try again.',
      });
      return false;
    }

    setCartState({
      lines: update.state.cart,
      recoveryMessage:
        update.persistence.cart === 'memory-only'
          ? getRecoveryMessage('storage-unavailable')
          : null,
    });
    setFeedback({ kind: 'status', message: 'Cart updated.' });
    return true;
  }

  return {
    cart: cartState.lines,
    recoveryMessage: cartState.recoveryMessage,
    feedback,
    applyCartOperation,
  };
}
