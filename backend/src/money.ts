/**
 * Rounds a money amount to whole cents. EPSILON nudges values such as
 * 1.005 that floating point stores as 1.00499… so they round up as expected.
 */
export function roundToCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
