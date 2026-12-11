const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Computes exact total price in integer paise so 19.99 * 3 evaluates to 59.97.
 */
export function calculateExactTotal(unitPrice: number, tickets: number): number {
  const paise = Math.round(unitPrice * 100);
  return (paise * tickets) / 100;
}

/**
 * Formats an amount in INR using Indian digit grouping (Q-10).
 */
export function formatInr(amount: number): string {
  if (amount === 0) {
    return 'Free';
  }
  return inrFormatter.format(amount);
}

export function formatInrNumeric(amount: number): string {
  return inrFormatter.format(amount);
}
