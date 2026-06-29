import { test, expect } from '@playwright/test';

test.describe('SaaS Pricing Catalog E2E Workflow', () => {

  test('walks through catalog entry creation, quote builder configuration, and viewing saved quote', async ({ page }) => {
    // 1. Open the application (starts on Quote Calculator view by default)
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Pricing Calculator');

    // 2. Go to Catalog Manager
    await page.click('button:has-text("Catalog Manager")');
    await expect(page.locator('h1')).toContainText('Catalog Manager');

    // 3. Create a new Product named "Support Desk"
    await page.fill('input[placeholder="Product Name (e.g. CRM Suite)"]', 'Support Desk');
    await page.fill('input[placeholder="Description (Optional)"]', 'Customer ticketing and support management software');
    await page.click('button:has-text("Add Product")');

    // Verify product select dropdown in table header contains "Support Desk" and is selected
    const productSelect = page.locator('#active-product-select');
    await expect(productSelect).toHaveValue(/^[0-9]+$/);
    
    // 4. Create an "Enterprise Desk" Tier for "Support Desk" at $75 per seat/mo
    await page.fill('input[placeholder="Tier Name (e.g. Enterprise)"]', 'Enterprise Desk');
    await page.fill('input[placeholder="Base Price ($ per seat/mo)"]', '75');
    await page.fill('input[placeholder="Tier Description"]', 'Full customer portal access with SLAs');
    await page.click('button:has-text("Add Product Tier")');

    // Verify base rates card lists Enterprise Desk
    await expect(page.locator('.card:has-text("Base Seat Rates")')).toContainText('Enterprise Desk');

    // 5. Create a new Feature named "SSO Desk" with code "sso_desk"
    await page.fill('input[placeholder="Feature Name (e.g. Audit Logs)"]', 'SSO Desk');
    await page.fill('input[placeholder="Unique Code (e.g. audit_logs)"]', 'sso_desk');
    await page.fill('input[placeholder="Feature Description"]', 'SAML 2.0 single sign-on integration');
    await page.click('button:has-text("Add Feature")');

    // Verify matrix lists the new feature row
    const featureRow = page.locator('tr:has-text("SSO Desk")');
    await expect(featureRow).toBeVisible();

    // 6. In the Matrix, configure "SSO Desk" as an "Add-on" for the "Enterprise Desk" tier
    const availabilityDropdown = featureRow.locator('select');
    await availabilityDropdown.selectOption('ADD_ON');
    
    // Wait for the matrix cell state to update
    await page.waitForTimeout(500);

    // Set pricing model to "Per Seat per Month" at $15/seat
    await featureRow.locator('button:has-text("Set Pricing")').click();
    
    const configCard = page.locator('.card:has-text("Configure Add-on Pricing")');
    await configCard.locator('select').selectOption('PER_SEAT_MONTHLY');
    await configCard.locator('input[type="number"]').fill('15');
    await configCard.locator('button:has-text("Save Pricing Rule")').click();
    
    // Wait for modal/panel to save and close
    await page.waitForTimeout(500);

    // 7. Go back to Quote Calculator
    await page.click('button:has-text("Quote Calculator")');
    await expect(page.locator('h1')).toContainText('Pricing Calculator');

    // Select the "Support Desk" product
    await page.selectOption('#quote-product-select', { label: 'Support Desk' });
    
    // Wait for state updates
    await page.waitForTimeout(500);

    // Select the "Enterprise Desk" tier (should be selected or click it)
    await page.click('button:has-text("Enterprise Desk")');

    // Set Seat Count to 20 seats
    await page.fill('input[type="number"]', '20');

    // Select the "SSO Desk" Paid Add-on checkbox by clicking the toggle slider
    const addonContainer = page.locator('.toggle-item:has-text("SSO Desk")');
    await addonContainer.locator('.toggle-slider').click();

    // Set SSO Desk seats to 5 seats (independent count)
    const customSeatInput = addonContainer.locator('input[type="number"]');
    await expect(customSeatInput).toBeVisible();
    await customSeatInput.fill('5');

    // Set manual quote discount to 10%
    await page.fill('#manual-discount-val', '10');

    // Check calculations breakdown in the sidebar:
    // Base cost: 20 seats * $75 = $1500. Annual term = 15% discount -> $1275/mo
    // Addon cost: 5 seats * $15 = $75/mo
    // Subtotal: $1350/mo. Manual Discount: 10% -> $1215/mo
    // Total Contract Value: $1215 * 12 months = $14,580
    const breakdown = page.locator('.card:has-text("Quote Breakdown")');
    await expect(breakdown).toContainText('$1,275.00'); // Base product subtotal
    await expect(breakdown).toContainText('SSO Desk (5 seats)');
    await expect(breakdown).toContainText('$75.00'); // Add-on cost
    await expect(breakdown).toContainText('-10%'); // Quote discount
    await expect(breakdown).toContainText('$1,215.00'); // Monthly Total
    await expect(breakdown).toContainText('$14,580.00'); // TCV

    // Fill client name and save
    await page.fill('#client-name', 'E2E Acme client');
    await page.click('button[type="submit"]:has-text("Save Quote")');

    // 8. Expect redirect to Saved Quotes history log
    await page.waitForURL(url => url.toString().includes('/') || url.toString().includes('#'), { timeout: 5000 });
    await expect(page.locator('h1')).toContainText('Saved Quotes');

    // Search and verify our quote shows in the grid
    await page.fill('input[placeholder="Search by client name..."]', 'E2E Acme client');
    const quoteRow = page.locator('table.catalog-table tbody tr').first();
    await expect(quoteRow).toContainText('E2E Acme client');
    await expect(quoteRow).toContainText('Enterprise Desk');
    await expect(quoteRow).toContainText('$1,215.00');
    await expect(quoteRow).toContainText('$14,580.00');

    // Click the row to inspect details in the right pane
    await quoteRow.click();
    const detailPane = page.locator('.card:has-text("Configuration Overview")');
    await expect(detailPane).toBeVisible();
    await expect(detailPane).toContainText('Support Desk');
    await expect(detailPane).toContainText('Enterprise Desk');
    await expect(detailPane).toContainText('20 seats');
    await expect(detailPane).toContainText('Annual');
    await expect(detailPane).toContainText('$1,275.00');
    await expect(detailPane).toContainText('SSO Desk');
    await expect(detailPane).toContainText('$75.00');
    await expect(detailPane).toContainText('$1,215.00');
    await expect(detailPane).toContainText('$14,580.00');

    // 9. Open the shareable read-only public URL
    const viewProposalLink = page.locator('a:has-text("View Public Proposal")');
    await expect(viewProposalLink).toBeVisible();
    
    const [publicPage] = await Promise.all([
      page.context().waitForEvent('page'),
      viewProposalLink.click()
    ]);

    await publicPage.waitForLoadState();
    
    // Verify public view details and mathematics
    await expect(publicPage.locator('body')).toContainText('E2E Acme client');
    await expect(publicPage.locator('body')).toContainText('Support Desk');
    await expect(publicPage.locator('body')).toContainText('Enterprise Desk');
    await expect(publicPage.locator('body')).toContainText('20 seats');
    await expect(publicPage.locator('body')).toContainText('Annual');
    await expect(publicPage.locator('body')).toContainText('Cost Breakdown');
    
    // Validate line item equations
    await expect(publicPage.locator('body')).toContainText('20 seats × $75.00/mo × 12 months × (1 - 15% term discount)');
    await expect(publicPage.locator('body')).toContainText('$15,300.00'); // $1,275 * 12
    await expect(publicPage.locator('body')).toContainText('5 seats × $15.00/seat/mo × 12 months');
    await expect(publicPage.locator('body')).toContainText('$900.00'); // $75 * 12
    await expect(publicPage.locator('body')).toContainText('Client Discount');
    await expect(publicPage.locator('body')).toContainText('10% overall discount');
    await expect(publicPage.locator('body')).toContainText('-$1,620.00'); // 10% of ($15,300 + $900) = $1,620
    await expect(publicPage.locator('body')).toContainText('$1,215.00/mo'); // Monthly total
    await expect(publicPage.locator('body')).toContainText('$14,580.00'); // Total Contract Value (TCV)
  });
});
