/**
 * SaaS Pricing Math Utility
 */

export type PricingModel = 'FIXED_MONTHLY' | 'PER_SEAT_MONTHLY' | 'PERCENT_OF_PRODUCT_COST';

/**
 * Calculates the monthly cost for the base product seat subscription.
 * Formula: Base Price * Seats * (1 - Term Discount / 100)
 */
export function calculateBaseCost(basePricePerSeat: number, seats: number, termDiscountPercent: number): number {
  const discountedSeatPrice = basePricePerSeat * (1 - termDiscountPercent / 100);
  return Number((discountedSeatPrice * seats).toFixed(2));
}

/**
 * Calculates the monthly cost for a single add-on feature.
 * Supports: Fixed, Per-Seat, and Percentage-of-Product-Cost models.
 */
export function calculateAddonCost(
  pricingModel: PricingModel | string,
  value: number,
  seats: number, // the custom seats count for this add-on
  baseProductCostMonth: number
): number {
  let cost = 0;
  if (pricingModel === 'FIXED_MONTHLY') {
    cost = value;
  } else if (pricingModel === 'PER_SEAT_MONTHLY') {
    cost = value * seats;
  } else if (pricingModel === 'PERCENT_OF_PRODUCT_COST') {
    cost = (value / 100) * baseProductCostMonth;
  }
  return Number(cost.toFixed(2));
}

/**
 * Calculates the final total monthly cost of a quote.
 * Formula: (Base Cost + Sum of Add-ons) * (1 - Manual Discount / 100)
 */
export function calculateTotalMonthlyCost(
  baseProductCostMonth: number,
  addonCosts: number[],
  manualDiscountPercent: number
): number {
  const subtotal = baseProductCostMonth + addonCosts.reduce((sum, cost) => sum + cost, 0);
  const total = subtotal * (1 - manualDiscountPercent / 100);
  return Number(total.toFixed(2));
}

/**
 * Calculates the Total Contract Value (TCV).
 * Formula: Monthly Total * Months
 */
export function calculateTotalContractValue(totalMonthlyCost: number, months: number): number {
  return Number((totalMonthlyCost * months).toFixed(2));
}
