/**
 * Computes exact total price in decimal currency using integer minor-unit arithmetic
 * so values such as 19.99 * 3 evaluate to 59.97 without binary floating-point drift.
 */
export function calculateTotalPrice(unitPrice: number, tickets: number): number {
  const minorUnits = Math.round(unitPrice * 100);
  return (minorUnits * tickets) / 100;
}
