import { describe, expect, it } from 'vitest';
import { calculateCheckoutPricing } from '../../domain/pricing';

describe('checkout pricing', () => {
  it('calculates one fee and tax from the combined eligible subtotal', () => {
    expect(calculateCheckoutPricing(24_000)).toEqual({
      success: true,
      value: {
        subtotalPaise: 24_000,
        deliveryFeePaise: 240,
        taxPaise: 600,
        totalPaise: 24_840,
      },
    });
  });

  it('rounds each charge independently using half-up paise rounding', () => {
    expect(calculateCheckoutPricing(20)).toEqual({
      success: true,
      value: {
        subtotalPaise: 20,
        deliveryFeePaise: 0,
        taxPaise: 1,
        totalPaise: 21,
      },
    });
    expect(calculateCheckoutPricing(50)).toEqual({
      success: true,
      value: {
        subtotalPaise: 50,
        deliveryFeePaise: 1,
        taxPaise: 1,
        totalPaise: 52,
      },
    });
  });

  it.each([-1, 0.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid subtotal %s',
    (subtotal) => {
      expect(calculateCheckoutPricing(subtotal)).toMatchObject({
        success: false,
        error: { code: 'invalid-subtotal' },
      });
    },
  );

  it('rejects a total that would exceed safe integer paise', () => {
    expect(calculateCheckoutPricing(Number.MAX_SAFE_INTEGER)).toMatchObject({
      success: false,
      error: { code: 'unsafe-total' },
    });
  });
});
