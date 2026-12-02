const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const INR_PAISE_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPaiseAsInr(paise: number): string {
  return INR_FORMATTER.format(paise / 100);
}

export function formatPaiseAsInrWithPaise(paise: number): string {
  return INR_PAISE_FORMATTER.format(paise / 100);
}
