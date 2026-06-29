import { describe, it, expect } from 'vitest';
import {
  calculateBaseCost,
  calculateAddonCost,
  calculateTotalMonthlyCost,
  calculateTotalContractValue
} from './pricing';

describe('SaaS Pricing Calculations Suite', () => {

  describe('Base Product Seat Calculation', () => {
    it('calculates cost without any term discount', () => {
      // 10 seats * $50/mo * 1.0 (0% discount)
      const cost = calculateBaseCost(50, 10, 0);
      expect(cost).toBe(500);
    });

    it('applies an annual term discount (15%) correctly', () => {
      // 25 seats * $50/mo * 0.85 = $1,062.50
      const cost = calculateBaseCost(50, 25, 15);
      expect(cost).toBe(1062.50);
    });

    it('applies a two-year term discount (25%) correctly', () => {
      // 100 seats * $100/mo * 0.75 = $7,500
      const cost = calculateBaseCost(100, 100, 25);
      expect(cost).toBe(7500);
    });
  });

  describe('Add-on Cost Calculations', () => {
    it('calculates FIXED_MONTHLY (flat rate) add-ons', () => {
      // Flat rate should just return the configured value, ignoring seats
      const cost = calculateAddonCost('FIXED_MONTHLY', 200, 10, 1000);
      expect(cost).toBe(200);
    });

    it('calculates PER_SEAT_MONTHLY add-ons using the configured seat count', () => {
      // API Access: 5 seats * $50/seat/mo = $250
      const cost = calculateAddonCost('PER_SEAT_MONTHLY', 50, 5, 1000);
      expect(cost).toBe(250);
    });

    it('calculates PERCENT_OF_PRODUCT_COST add-ons based on base product cost', () => {
      // Anomaly detection: 10% of base product cost ($1,275) = $127.50
      const cost = calculateAddonCost('PERCENT_OF_PRODUCT_COST', 10, 0, 1275);
      expect(cost).toBe(127.50);
    });
  });

  describe('Overall Quote Cost & TCV Calculations', () => {
    it('calculates total monthly cost with no manual discount', () => {
      // Base: $1,275, Addons: $200 (SSO) + $250 (API access) = $1,725
      const total = calculateTotalMonthlyCost(1275, [200, 250], 0);
      expect(total).toBe(1725);
    });

    it('applies custom client discount percentage to monthly totals', () => {
      // Base: $1,275, Addons: $450, Subtotal = $1,725. Discount = 10%
      // Total = $1,725 * 0.9 = $1,552.50
      const total = calculateTotalMonthlyCost(1275, [200, 250], 10);
      expect(total).toBe(1552.50);
    });

    it('calculates Total Contract Value (TCV) across term length', () => {
      // Monthly: $1,552.50 * 12 months = $18,630
      const tcv = calculateTotalContractValue(1552.50, 12);
      expect(tcv).toBe(18630);
    });
  });

  describe('Complex Combined Pricing Test Case (matches Excel samples)', () => {
    it('performs exact math matching the sample-quote.xlsx workbook', () => {
      // Context from sample-quote.xlsx:
      // Product: Analytics Suite
      // Tier: Growth (Base Price: $50)
      // Seats: 25
      // Term: Annual (12 months, 15% discount on base)
      // Add-on: Single Sign-On (SSO) - FIXED_MONTHLY, Value: $200
      // Add-on: API access - PER_SEAT_MONTHLY, Value: $50, Seats: 5
      // Overall Quote Discount: 0%

      // 1. Calculate Base Product monthly cost
      const baseCost = calculateBaseCost(50, 25, 15);
      expect(baseCost).toBe(1062.50); // $1062.50/mo. Over 12 mos = $12,750

      // 2. Calculate Addon monthly costs
      const ssoCost = calculateAddonCost('FIXED_MONTHLY', 200, 0, baseCost);
      expect(ssoCost).toBe(200); // $200/mo. Over 12 mos = $2,400

      const apiCost = calculateAddonCost('PER_SEAT_MONTHLY', 50, 5, baseCost);
      expect(apiCost).toBe(250); // $250/mo. Over 12 mos = $3,000

      // 3. Total Monthly Cost
      const monthlyTotal = calculateTotalMonthlyCost(baseCost, [ssoCost, apiCost], 0);
      expect(monthlyTotal).toBe(1512.50);

      // 4. Total Contract Value (TCV)
      const tcv = calculateTotalContractValue(monthlyTotal, 12);
      expect(tcv).toBe(18150); // Matches $18,150 total on the sample spreadsheet
    });
  });
});
