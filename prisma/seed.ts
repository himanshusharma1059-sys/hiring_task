import { PrismaClient, AvailabilityType, PricingModelType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Seed Term Discounts
  const termDiscounts = [
    { termLength: 'Monthly', discountPercent: 0.0, months: 1 },
    { termLength: 'Annual', discountPercent: 15.0, months: 12 },
    { termLength: 'Two-year', discountPercent: 25.0, months: 24 },
  ];

  for (const td of termDiscounts) {
    await prisma.termDiscount.upsert({
      where: { termLength: td.termLength },
      update: { discountPercent: td.discountPercent, months: td.months },
      create: td,
    });
  }
  console.log('Term discounts seeded.');

  // 2. Seed Product
  const product = await prisma.product.upsert({
    where: { id: 1 },
    update: { name: 'Analytics Suite', description: 'Enterprise-grade analytics and business intelligence platform.' },
    create: {
      id: 1,
      name: 'Analytics Suite',
      description: 'Enterprise-grade analytics and business intelligence platform.',
    },
  });
  console.log('Product seeded:', product.name);

  // 3. Seed Product Tiers
  const tiers = [
    { name: 'Starter', basePrice: 25.0, description: 'Entry tier for small teams.' },
    { name: 'Growth', basePrice: 50.0, description: 'Mid-market tier with advanced collaboration.' },
    { name: 'Enterprise', basePrice: 100.0, description: 'Full-featured tier for large operations.' },
  ];

  const createdTiers: Record<string, any> = {};
  for (const t of tiers) {
    const createdTier = await prisma.productTier.upsert({
      where: { productId_name: { productId: product.id, name: t.name } },
      update: { basePrice: t.basePrice, description: t.description },
      create: {
        productId: product.id,
        name: t.name,
        basePrice: t.basePrice,
        description: t.description,
      },
    });
    createdTiers[t.name] = createdTier;
  }
  console.log('Product tiers seeded.');

  // 4. Seed Features
  const features = [
    { code: 'realtime_dashboards', name: 'Real-time dashboards', description: 'Live reporting dashboard widgets' },
    { code: 'custom_reports', name: 'Custom reports', description: 'Build and export tailored reports' },
    { code: 'api_access', name: 'API access', description: 'Programmatic access to data endpoints' },
    { code: 'sso', name: 'Single Sign-On (SSO)', description: 'SAML and OIDC authentication integration' },
    { code: 'anomaly_detection', name: 'Advanced anomaly detection', description: 'AI-driven alert triggers for data spikes' },
    { code: 'dedicated_support', name: 'Dedicated support', description: '24/7 technical customer support staff' },
    { code: 'white_label', name: 'White-label option', description: 'Custom domain and custom portal branding' },
    { code: 'custom_integrations', name: 'Custom integrations', description: 'Tailored connection connectors to external platforms' },
  ];

  const createdFeatures: Record<string, any> = {};
  for (const f of features) {
    const createdFeat = await prisma.feature.upsert({
      where: { code: f.code },
      update: { name: f.name, description: f.description },
      create: f,
    });
    createdFeatures[f.code] = createdFeat;
  }
  console.log('Features seeded.');

  // 5. Seed Feature Availability Matrix
  const availabilityMatrix = {
    Starter: {
      realtime_dashboards: AvailabilityType.INCLUDED,
      custom_reports: AvailabilityType.NOT_AVAILABLE,
      api_access: AvailabilityType.NOT_AVAILABLE,
      sso: AvailabilityType.NOT_AVAILABLE,
      anomaly_detection: AvailabilityType.NOT_AVAILABLE,
      dedicated_support: AvailabilityType.NOT_AVAILABLE,
      white_label: AvailabilityType.NOT_AVAILABLE,
      custom_integrations: AvailabilityType.NOT_AVAILABLE,
    },
    Growth: {
      realtime_dashboards: AvailabilityType.INCLUDED,
      custom_reports: AvailabilityType.INCLUDED,
      api_access: AvailabilityType.ADD_ON,
      sso: AvailabilityType.ADD_ON,
      anomaly_detection: AvailabilityType.ADD_ON,
      dedicated_support: AvailabilityType.NOT_AVAILABLE,
      white_label: AvailabilityType.ADD_ON,
      custom_integrations: AvailabilityType.ADD_ON,
    },
    Enterprise: {
      realtime_dashboards: AvailabilityType.INCLUDED,
      custom_reports: AvailabilityType.INCLUDED,
      api_access: AvailabilityType.INCLUDED,
      sso: AvailabilityType.INCLUDED,
      anomaly_detection: AvailabilityType.INCLUDED,
      dedicated_support: AvailabilityType.INCLUDED,
      white_label: AvailabilityType.ADD_ON,
      custom_integrations: AvailabilityType.ADD_ON,
    },
  };

  for (const [tierName, matrix] of Object.entries(availabilityMatrix)) {
    const tier = createdTiers[tierName];
    for (const [featCode, availType] of Object.entries(matrix)) {
      const feature = createdFeatures[featCode];
      await prisma.featureAvailability.upsert({
        where: { tierId_featureId: { tierId: tier.id, featureId: feature.id } },
        update: { availability: availType },
        create: {
          tierId: tier.id,
          featureId: feature.id,
          availability: availType,
        },
      });
    }
  }
  console.log('Feature availability matrix seeded.');

  // 6. Seed Add-on Pricing
  const addonPricings = [
    // Growth Tier Add-ons
    {
      tierName: 'Growth',
      featCode: 'api_access',
      pricingModel: PricingModelType.PER_SEAT_MONTHLY,
      value: 50.0,
    },
    {
      tierName: 'Growth',
      featCode: 'sso',
      pricingModel: PricingModelType.FIXED_MONTHLY,
      value: 200.0,
    },
    {
      tierName: 'Growth',
      featCode: 'anomaly_detection',
      pricingModel: PricingModelType.PERCENT_OF_PRODUCT_COST,
      value: 10.0, // 10%
    },
    {
      tierName: 'Growth',
      featCode: 'white_label',
      pricingModel: PricingModelType.FIXED_MONTHLY,
      value: 500.0,
    },
    {
      tierName: 'Growth',
      featCode: 'custom_integrations',
      pricingModel: PricingModelType.FIXED_MONTHLY,
      value: 1000.0,
    },
    // Enterprise Tier Add-ons
    {
      tierName: 'Enterprise',
      featCode: 'white_label',
      pricingModel: PricingModelType.FIXED_MONTHLY,
      value: 300.0, // Cheaper than Growth
    },
    {
      tierName: 'Enterprise',
      featCode: 'custom_integrations',
      pricingModel: PricingModelType.PERCENT_OF_PRODUCT_COST,
      value: 5.0, // 5%
    },
  ];

  for (const ap of addonPricings) {
    const tier = createdTiers[ap.tierName];
    const feature = createdFeatures[ap.featCode];
    await prisma.addonPricing.upsert({
      where: { tierId_featureId: { tierId: tier.id, featureId: feature.id } },
      update: { pricingModel: ap.pricingModel, value: ap.value },
      create: {
        tierId: tier.id,
        featureId: feature.id,
        pricingModel: ap.pricingModel,
        value: ap.value,
      },
    });
  }
  console.log('Add-on pricing seeded.');
  console.log('Database seeding complete successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
