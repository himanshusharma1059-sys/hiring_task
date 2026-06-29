import { PrismaClient, AvailabilityType, PricingModelType } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

// -------------------------------------------------------------
// In-Memory Database Fallback Definition
// -------------------------------------------------------------

export interface Product {
  id: number;
  name: string;
  description: string | null;
}

export interface ProductTier {
  id: number;
  productId: number;
  name: string;
  basePrice: number;
  description: string | null;
}

export interface Feature {
  id: number;
  name: string;
  code: string;
  description: string | null;
}

export interface FeatureAvailability {
  id: number;
  tierId: number;
  featureId: number;
  availability: AvailabilityType;
}

export interface AddonPricing {
  id: number;
  tierId: number;
  featureId: number;
  pricingModel: PricingModelType;
  value: number;
}

export interface TermDiscount {
  id: number;
  termLength: string;
  discountPercent: number;
  months: number;
}

export interface SavedQuoteAddon {
  id: number;
  quoteId: number;
  featureId: number;
  pricingModel: PricingModelType;
  value: number;
  seats?: number | null;
  calculatedCostMonth: number;
}

export interface SavedQuote {
  id: number;
  clientName: string;
  productId: number;
  tierId: number;
  seats: number;
  termId: number;
  baseCostPerSeatMonth: number;
  discountPercentApplied: number;
  manualDiscountPercent: number;
  calculatedBaseCostMonth: number;
  totalAddonCostMonth: number;
  totalMonthlyCost: number;
  totalContractValue: number;
  createdAt: Date;
  addons: SavedQuoteAddon[];
}

// Global In-Memory state singleton
const globalForCatalog = global as any;

if (!globalForCatalog.inMemoryCatalog) {
  globalForCatalog.inMemoryCatalog = {
    products: [
      { id: 1, name: 'Analytics Suite', description: 'Enterprise-grade analytics and business intelligence platform.' }
    ] as Product[],
    tiers: [
      { id: 1, productId: 1, name: 'Starter', basePrice: 25.0, description: 'Entry tier for small teams.' },
      { id: 2, productId: 1, name: 'Growth', basePrice: 50.0, description: 'Mid-market tier with advanced collaboration.' },
      { id: 3, productId: 1, name: 'Enterprise', basePrice: 100.0, description: 'Full-featured tier for large operations.' }
    ] as ProductTier[],
    features: [
      { id: 1, code: 'realtime_dashboards', name: 'Real-time dashboards', description: 'Live reporting dashboard widgets' },
      { id: 2, code: 'custom_reports', name: 'Custom reports', description: 'Build and export tailored reports' },
      { id: 3, code: 'api_access', name: 'API access', description: 'Programmatic access to data endpoints' },
      { id: 4, code: 'sso', name: 'Single Sign-On (SSO)', description: 'SAML and OIDC authentication integration' },
      { id: 5, code: 'anomaly_detection', name: 'Advanced anomaly detection', description: 'AI-driven alert triggers for data spikes' },
      { id: 6, code: 'dedicated_support', name: 'Dedicated support', description: '24/7 technical customer support staff' },
      { id: 7, code: 'white_label', name: 'White-label option', description: 'Custom domain and custom portal branding' },
      { id: 8, code: 'custom_integrations', name: 'Custom integrations', description: 'Tailored connection connectors to external platforms' }
    ] as Feature[],
    availability: [
      // Starter
      { id: 1, tierId: 1, featureId: 1, availability: AvailabilityType.INCLUDED },
      { id: 2, tierId: 1, featureId: 2, availability: AvailabilityType.NOT_AVAILABLE },
      { id: 3, tierId: 1, featureId: 3, availability: AvailabilityType.NOT_AVAILABLE },
      { id: 4, tierId: 1, featureId: 4, availability: AvailabilityType.NOT_AVAILABLE },
      { id: 5, tierId: 1, featureId: 5, availability: AvailabilityType.NOT_AVAILABLE },
      { id: 6, tierId: 1, featureId: 6, availability: AvailabilityType.NOT_AVAILABLE },
      { id: 7, tierId: 1, featureId: 7, availability: AvailabilityType.NOT_AVAILABLE },
      { id: 8, tierId: 1, featureId: 8, availability: AvailabilityType.NOT_AVAILABLE },
      // Growth
      { id: 9, tierId: 2, featureId: 1, availability: AvailabilityType.INCLUDED },
      { id: 10, tierId: 2, featureId: 2, availability: AvailabilityType.INCLUDED },
      { id: 11, tierId: 2, featureId: 3, availability: AvailabilityType.ADD_ON },
      { id: 12, tierId: 2, featureId: 4, availability: AvailabilityType.ADD_ON },
      { id: 13, tierId: 2, featureId: 5, availability: AvailabilityType.ADD_ON },
      { id: 14, tierId: 2, featureId: 6, availability: AvailabilityType.NOT_AVAILABLE },
      { id: 15, tierId: 2, featureId: 7, availability: AvailabilityType.ADD_ON },
      { id: 16, tierId: 2, featureId: 8, availability: AvailabilityType.ADD_ON },
      // Enterprise
      { id: 17, tierId: 3, featureId: 1, availability: AvailabilityType.INCLUDED },
      { id: 18, tierId: 3, featureId: 2, availability: AvailabilityType.INCLUDED },
      { id: 19, tierId: 3, featureId: 3, availability: AvailabilityType.INCLUDED },
      { id: 20, tierId: 3, featureId: 4, availability: AvailabilityType.INCLUDED },
      { id: 21, tierId: 3, featureId: 5, availability: AvailabilityType.INCLUDED },
      { id: 22, tierId: 3, featureId: 6, availability: AvailabilityType.INCLUDED },
      { id: 23, tierId: 3, featureId: 7, availability: AvailabilityType.ADD_ON },
      { id: 24, tierId: 3, featureId: 8, availability: AvailabilityType.ADD_ON }
    ] as FeatureAvailability[],
    addonPricing: [
      // Growth
      { id: 1, tierId: 2, featureId: 3, pricingModel: PricingModelType.PER_SEAT_MONTHLY, value: 50.0 },
      { id: 2, tierId: 2, featureId: 4, pricingModel: PricingModelType.FIXED_MONTHLY, value: 200.0 },
      { id: 3, tierId: 2, featureId: 5, pricingModel: PricingModelType.PERCENT_OF_PRODUCT_COST, value: 10.0 },
      { id: 4, tierId: 2, featureId: 7, pricingModel: PricingModelType.FIXED_MONTHLY, value: 500.0 },
      { id: 5, tierId: 2, featureId: 8, pricingModel: PricingModelType.FIXED_MONTHLY, value: 1000.0 },
      // Enterprise
      { id: 6, tierId: 3, featureId: 7, pricingModel: PricingModelType.FIXED_MONTHLY, value: 300.0 },
      { id: 7, tierId: 3, featureId: 8, pricingModel: PricingModelType.PERCENT_OF_PRODUCT_COST, value: 5.0 }
    ] as AddonPricing[],
    termDiscounts: [
      { id: 1, termLength: 'Monthly', discountPercent: 0.0, months: 1 },
      { id: 2, termLength: 'Annual', discountPercent: 15.0, months: 12 },
      { id: 3, termLength: 'Two-year', discountPercent: 25.0, months: 24 }
    ] as TermDiscount[],
    quotes: [] as SavedQuote[]
  };
}

interface InMemoryCatalogType {
  products: Product[];
  tiers: ProductTier[];
  features: Feature[];
  availability: FeatureAvailability[];
  addonPricing: AddonPricing[];
  termDiscounts: TermDiscount[];
  quotes: SavedQuote[];
}

let inMemoryCatalog = globalForCatalog.inMemoryCatalog as InMemoryCatalogType;

// -------------------------------------------------------------
// Database Connection Initialization
// -------------------------------------------------------------

let prisma: PrismaClient | null = null;
let useFallback = true;
let hasInitiatedConnection = false;

async function initDb() {
  if (hasInitiatedConnection) return;
  hasInitiatedConnection = true;

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.warn('DATABASE_URL is not set. Falling back to in-memory database.');
    useFallback = true;
    return;
  }

  try {
    const pool = new Pool({ connectionString: dbUrl });
    const adapter = new PrismaPg(pool);
    prisma = new PrismaClient({ adapter });
    // Test the database connection with a query
    await prisma.$queryRaw`SELECT 1`;
    useFallback = false;
    console.log('Successfully connected to PostgreSQL database via Prisma Pg adapter!');
  } catch (err) {
    console.error('Failed to connect to PostgreSQL database. Falling back to in-memory database.', err);
    useFallback = true;
  }
}

// Export a function to check active mode
export async function getDbMode() {
  await initDb();
  return useFallback ? 'in-memory' : 'postgres';
}

// Helper to convert Decimal type to number for Prisma response
function convertDecimals(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(convertDecimals);
  
  const newObj: any = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val && typeof val === 'object' && val.constructor && val.constructor.name === 'Decimal') {
      newObj[key] = Number(val);
    } else if (val instanceof Date) {
      newObj[key] = val;
    } else if (typeof val === 'object') {
      newObj[key] = convertDecimals(val);
    } else {
      newObj[key] = val;
    }
  }
  return newObj;
}

// -------------------------------------------------------------
// Unified Data Methods
// -------------------------------------------------------------

export async function getCatalog() {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const products = await prisma.product.findMany({ include: { tiers: true } });
      const features = await prisma.feature.findMany();
      const availability = await prisma.featureAvailability.findMany();
      const addonPricing = await prisma.addonPricing.findMany();
      const termDiscounts = await prisma.termDiscount.findMany();

      return convertDecimals({
        products,
        features,
        availability,
        addonPricing,
        termDiscounts
      });
    } catch (err) {
      console.error('MySQL read failed, using in-memory catalog data.', err);
    }
  }

  // Fallback
  return {
    products: inMemoryCatalog.products.map(p => ({
      ...p,
      tiers: inMemoryCatalog.tiers.filter(t => t.productId === p.id)
    })),
    features: inMemoryCatalog.features,
    availability: inMemoryCatalog.availability,
    addonPricing: inMemoryCatalog.addonPricing,
    termDiscounts: inMemoryCatalog.termDiscounts
  };
}

export async function updateFeatureAvailability(tierId: number, featureId: number, availability: AvailabilityType) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const record = await prisma.featureAvailability.upsert({
        where: { tierId_featureId: { tierId, featureId } },
        update: { availability },
        create: { tierId, featureId, availability }
      });
      return convertDecimals(record);
    } catch (err) {
      console.error('MySQL availability update failed, using in-memory fallback.', err);
    }
  }

  // Fallback
  const existing = inMemoryCatalog.availability.find(a => a.tierId === tierId && a.featureId === featureId);
  if (existing) {
    existing.availability = availability;
    return existing;
  } else {
    const record = {
      id: inMemoryCatalog.availability.length + 1,
      tierId,
      featureId,
      availability
    };
    inMemoryCatalog.availability.push(record);
    return record;
  }
}

export async function updateAddonPricing(tierId: number, featureId: number, pricingModel: PricingModelType, value: number) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const record = await prisma.addonPricing.upsert({
        where: { tierId_featureId: { tierId, featureId } },
        update: { pricingModel, value },
        create: { tierId, featureId, pricingModel, value }
      });
      return convertDecimals(record);
    } catch (err) {
      console.error('MySQL add-on pricing update failed, using in-memory fallback.', err);
    }
  }

  // Fallback
  const existing = inMemoryCatalog.addonPricing.find(a => a.tierId === tierId && a.featureId === featureId);
  if (existing) {
    existing.pricingModel = pricingModel;
    existing.value = value;
    return existing;
  } else {
    const record = {
      id: inMemoryCatalog.addonPricing.length + 1,
      tierId,
      featureId,
      pricingModel,
      value
    };
    inMemoryCatalog.addonPricing.push(record);
    return record;
  }
}

export async function saveQuote(data: {
  clientName: string;
  productId: number;
  tierId: number;
  seats: number;
  termId: number;
  baseCostPerSeatMonth: number;
  discountPercentApplied: number;
  manualDiscountPercent: number;
  calculatedBaseCostMonth: number;
  totalAddonCostMonth: number;
  totalMonthlyCost: number;
  totalContractValue: number;
  addons: Array<{
    featureId: number;
    pricingModel: PricingModelType;
    value: number;
    seats?: number | null;
    calculatedCostMonth: number;
  }>;
}) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const record = await prisma.savedQuote.create({
        data: {
          clientName: data.clientName,
          productId: data.productId,
          tierId: data.tierId,
          seats: data.seats,
          termId: data.termId,
          baseCostPerSeatMonth: data.baseCostPerSeatMonth,
          discountPercentApplied: data.discountPercentApplied,
          manualDiscountPercent: data.manualDiscountPercent,
          calculatedBaseCostMonth: data.calculatedBaseCostMonth,
          totalAddonCostMonth: data.totalAddonCostMonth,
          totalMonthlyCost: data.totalMonthlyCost,
          totalContractValue: data.totalContractValue,
          addons: {
            create: data.addons.map(a => ({
              featureId: a.featureId,
              pricingModel: a.pricingModel,
              value: a.value,
              seats: a.seats,
              calculatedCostMonth: a.calculatedCostMonth
            }))
          }
        },
        include: { addons: true }
      });
      return convertDecimals(record);
    } catch (err) {
      console.error('PostgreSQL quote save failed, saving in-memory.', err);
    }
  }

  // Fallback
  const newQuoteId = inMemoryCatalog.quotes.length + 1;
  const newAddons = data.addons.map((a, idx) => ({
    id: idx + 1,
    quoteId: newQuoteId,
    featureId: a.featureId,
    pricingModel: a.pricingModel,
    value: a.value,
    seats: a.seats || null,
    calculatedCostMonth: a.calculatedCostMonth
  }));

  const newQuote: SavedQuote = {
    id: newQuoteId,
    clientName: data.clientName,
    productId: data.productId,
    tierId: data.tierId,
    seats: data.seats,
    termId: data.termId,
    baseCostPerSeatMonth: data.baseCostPerSeatMonth,
    discountPercentApplied: data.discountPercentApplied,
    manualDiscountPercent: data.manualDiscountPercent,
    calculatedBaseCostMonth: data.calculatedBaseCostMonth,
    totalAddonCostMonth: data.totalAddonCostMonth,
    totalMonthlyCost: data.totalMonthlyCost,
    totalContractValue: data.totalContractValue,
    createdAt: new Date(),
    addons: newAddons
  };

  inMemoryCatalog.quotes.push(newQuote);
  return newQuote;
}

export async function getQuotes() {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const records = await prisma.savedQuote.findMany({
        include: { addons: true },
        orderBy: { createdAt: 'desc' }
      });
      return convertDecimals(records);
    } catch (err) {
      console.error('PostgreSQL quotes read failed, returning in-memory quotes.', err);
    }
  }

  // Fallback
  return [...inMemoryCatalog.quotes].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getQuoteById(id: number) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const record = await prisma.savedQuote.findUnique({
        where: { id },
        include: { addons: true }
      });
      return convertDecimals(record);
    } catch (err) {
      console.error('PostgreSQL quote fetch by ID failed, trying in-memory.', err);
    }
  }

  // Fallback
  const found = inMemoryCatalog.quotes.find(q => q.id === id);
  return found ? { ...found } : null;
}

export async function deleteQuote(id: number) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      await prisma.savedQuote.delete({
        where: { id }
      });
      return { success: true };
    } catch (err) {
      console.error('PostgreSQL quote delete failed, applying in-memory fallback.', err);
    }
  }

  // Fallback
  const idx = inMemoryCatalog.quotes.findIndex(q => q.id === id);
  if (idx > -1) {
    inMemoryCatalog.quotes.splice(idx, 1);
    return { success: true };
  }
  return { success: false };
}

// -------------------------------------------------------------
// Catalog Extension Methods
// -------------------------------------------------------------

export async function createProduct(name: string, description?: string) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const record = await prisma.product.create({
        data: { name, description }
      });
      return convertDecimals(record);
    } catch (err) {
      console.error('PostgreSQL product creation failed, using in-memory.', err);
    }
  }

  // Fallback
  const newProduct: Product = {
    id: inMemoryCatalog.products.length + 1,
    name,
    description: description || null
  };
  inMemoryCatalog.products.push(newProduct);
  return newProduct;
}

export async function createOrUpdateProductTier(productId: number, name: string, basePrice: number, description?: string) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const record = await prisma.productTier.upsert({
        where: { productId_name: { productId, name } },
        update: { basePrice, description },
        create: { productId, name, basePrice, description }
      });
      return convertDecimals(record);
    } catch (err) {
      console.error('PostgreSQL tier create/update failed, using in-memory.', err);
    }
  }

  // Fallback
  const existing = inMemoryCatalog.tiers.find(t => t.productId === productId && t.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    existing.basePrice = basePrice;
    existing.description = description || null;
    return existing;
  } else {
    const newTier: ProductTier = {
      id: inMemoryCatalog.tiers.length + 1,
      productId,
      name,
      basePrice,
      description: description || null
    };
    inMemoryCatalog.tiers.push(newTier);
    return newTier;
  }
}

export async function createFeature(name: string, code: string, description?: string) {
  await initDb();
  if (!useFallback && prisma) {
    try {
      const record = await prisma.feature.upsert({
        where: { code },
        update: { name, description },
        create: { name, code, description }
      });
      return convertDecimals(record);
    } catch (err) {
      console.error('PostgreSQL feature creation failed, using in-memory.', err);
    }
  }

  // Fallback
  const existing = inMemoryCatalog.features.find(f => f.code === code);
  if (existing) {
    existing.name = name;
    existing.description = description || null;
    return existing;
  } else {
    const newFeature: Feature = {
      id: inMemoryCatalog.features.length + 1,
      name,
      code,
      description: description || null
    };
    inMemoryCatalog.features.push(newFeature);
    
    // Auto-create feature availability as NOT_AVAILABLE for all existing tiers
    for (const tier of inMemoryCatalog.tiers) {
      inMemoryCatalog.availability.push({
        id: inMemoryCatalog.availability.length + 1,
        tierId: tier.id,
        featureId: newFeature.id,
        availability: AvailabilityType.NOT_AVAILABLE
      });
    }
    
    return newFeature;
  }
}
