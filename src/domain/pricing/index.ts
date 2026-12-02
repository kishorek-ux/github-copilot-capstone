export interface CheckoutPricing {
  subtotalPaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  totalPaise: number;
}

export type PricingResult =
  | { success: true; value: CheckoutPricing }
  | {
      success: false;
      error: {
        code: 'invalid-subtotal' | 'unsafe-total';
        message: string;
      };
    };

function roundHalfUp(numerator: bigint, denominator: bigint): bigint {
  return (numerator + denominator / 2n) / denominator;
}

export function calculateCheckoutPricing(subtotalPaise: number): PricingResult {
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise < 0) {
    return {
      success: false,
      error: {
        code: 'invalid-subtotal',
        message: 'Eligible item subtotal must be a non-negative safe integer in paise.',
      },
    };
  }

  const subtotal = BigInt(subtotalPaise);
  const deliveryFee = roundHalfUp(subtotal, 100n);
  const tax = roundHalfUp(subtotal, 40n);
  const total = subtotal + deliveryFee + tax;
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    return {
      success: false,
      error: {
        code: 'unsafe-total',
        message: 'Checkout total exceeds the safe integer range in paise.',
      },
    };
  }

  return {
    success: true,
    value: {
      subtotalPaise,
      deliveryFeePaise: Number(deliveryFee),
      taxPaise: Number(tax),
      totalPaise: Number(total),
    },
  };
}
