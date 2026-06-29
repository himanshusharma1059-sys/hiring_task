'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';

interface SavedQuoteAddon {
  id: number;
  quoteId: number;
  featureId: number;
  pricingModel: string;
  value: number;
  seats?: number | null;
  calculatedCostMonth: number;
}

interface SavedQuote {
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
  createdAt: string;
  addons: SavedQuoteAddon[];
}

interface Catalog {
  products: Array<{
    id: number;
    name: string;
    description: string | null;
    tiers: Array<{ id: number; name: string; basePrice: number; description: string | null }>;
  }>;
  features: Array<{ id: number; name: string; code: string; description: string | null }>;
  termDiscounts: Array<{ id: number; termLength: string; discountPercent: number; months: number }>;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PublicQuotePage({ params }: PageProps) {
  const resolvedParams = use(params);
  const quoteId = resolvedParams.id;

  const [quote, setQuote] = useState<SavedQuote | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Fetch Quote
        const quoteRes = await fetch(`/api/quotes/${quoteId}`);
        const quoteResult = await quoteRes.json();
        
        if (!quoteRes.ok || !quoteResult.data) {
          setError(quoteResult.error || 'Quote not found');
          setLoading(false);
          return;
        }
        
        // Fetch Catalog
        const catalogRes = await fetch('/api/catalog');
        const catalogResult = await catalogRes.json();
        
        if (!catalogRes.ok || !catalogResult.catalog) {
          setError(catalogResult.error || 'Failed to load catalog metadata');
          setLoading(false);
          return;
        }

        setQuote(quoteResult.data);
        setCatalog(catalogResult.catalog);
      } catch (err) {
        setError('Connection error. Could not retrieve quote details.');
      } finally {
        setLoading(false);
      }
    };

    if (quoteId) {
      loadData();
    }
  }, [quoteId]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#0b0f19' }}>
        <div style={{ width: '40px', height: '40px', border: '4px solid rgba(255,255,255,0.08)', borderTopColor: '#8b5cf6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <p style={{ marginTop: '1rem', color: '#94a3b8' }}>Loading proposal details...</p>
        <style jsx global>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  if (error || !quote || !catalog) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#0b0f19', padding: '2rem' }}>
        <div style={{ maxWidth: '500px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '2rem', borderRadius: '12px', textAlign: 'center' }}>
          <h2 style={{ color: '#ef4444', marginBottom: '1rem' }}>Quote Unresolved</h2>
          <p style={{ color: '#94a3b8', marginBottom: '1.5rem' }}>{error || 'The requested quote could not be loaded.'}</p>
          <Link href="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            Go to Portal Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { products, features, termDiscounts } = catalog;

  // Resolve Metadata Names
  const product = products.find(p => p.id === quote.productId);
  const productName = product?.name || 'SaaS Product';
  const tierName = product?.tiers.find(t => t.id === quote.tierId)?.name || 'Custom Tier';
  const term = termDiscounts.find(t => t.id === quote.termId);
  const termName = term?.termLength || 'Term';
  const termMonths = term?.months || 1;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getFeatureName = (featureId: number) => {
    return features.find(f => f.id === featureId)?.name || 'Add-on Feature';
  };

  // Pricing math calculations for line item descriptions
  const basePricePerSeat = Number(quote.baseCostPerSeatMonth);
  const termDiscountPercent = Number(quote.discountPercentApplied);
  const subtotalBeforeManualDiscount = Number(quote.calculatedBaseCostMonth) + Number(quote.totalAddonCostMonth);
  
  // Expiration date (30 days from creation)
  const expirationDate = new Date(quote.createdAt);
  expirationDate.setDate(expirationDate.getDate() + 30);

  return (
    <div style={{ background: '#0b0f19', minHeight: '100vh', padding: '3rem 1.5rem' }}>
      {/* Decorative glows */}
      <div style={{ position: 'absolute', top: 0, right: 0, width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, rgba(0,0,0,0) 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(236,72,153,0.04) 0%, rgba(0,0,0,0) 70%)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Back navigation helper for internal analysts (invisible or secondary for clients) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back to Dashboard
          </Link>
          <button 
            onClick={() => window.print()} 
            className="btn btn-secondary" 
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', borderRadius: '6px' }}
          >
            Print Proposal
          </button>
        </div>

        {/* Invoice Container */}
        <div className="card" style={{ padding: '3rem', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', background: 'rgba(22, 28, 45, 0.6)', backdropFilter: 'blur(20px)', boxShadow: '0 20px 50px rgba(0,0,0,0.6)' }}>
          
          {/* Header Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '2rem', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div>
              <div style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
                PRICING PROPOSAL
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff' }}>{quote.clientName}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Proposal Reference</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', margin: '0.25rem 0' }}>#QT-{quote.id.toString().padStart(5, '0')}</div>
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Issued: {formatDate(quote.createdAt)}</div>
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Valid until: {formatDate(expirationDate.toISOString())}</div>
            </div>
          </div>

          {/* Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', marginBottom: '3rem', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '10px' }}>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>Product</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>{productName}</span>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>Selected Tier</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#06b6d4' }}>{tierName}</span>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>Seats Configured</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>{quote.seats} seats</span>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>Contract Term</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>{termName} ({termMonths} months)</span>
            </div>
          </div>

          {/* Items Table */}
          <div style={{ marginBottom: '3.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8', marginBottom: '1rem' }}>Cost Breakdown</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(255,255,255,0.08)', color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: 700 }}>
                  <th style={{ padding: '0.75rem 0.5rem', width: '30%' }}>Line Item</th>
                  <th style={{ padding: '0.75rem 0.5rem', width: '45%' }}>How it was calculated</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right', width: '25%' }}>Amount ({termMonths} mos)</th>
                </tr>
              </thead>
              <tbody>
                {/* Base Product Row */}
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: '0.9rem' }}>
                  <td style={{ padding: '1.25rem 0.5rem' }}>
                    <div style={{ fontWeight: 700, color: '#fff' }}>{productName}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{tierName} Tier Subscription</div>
                  </td>
                  <td style={{ padding: '1.25rem 0.5rem', color: '#94a3b8', fontSize: '0.85rem', lineHeight: '1.4' }}>
                    <div>
                      {quote.seats} seats × {formatCurrency(basePricePerSeat)}/mo × {termMonths} months
                      {termDiscountPercent > 0 && ` × (1 - ${termDiscountPercent}% term discount)`}
                    </div>
                    {termDiscountPercent > 0 && (
                      <div style={{ fontSize: '0.75rem', color: '#10b981', marginTop: '0.15rem' }}>
                        Includes {termDiscountPercent}% discount for {termName.toLowerCase()} commitment
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '1.25rem 0.5rem', textAlign: 'right', fontWeight: 700, color: '#fff' }}>
                    {formatCurrency(Number(quote.calculatedBaseCostMonth) * termMonths)}
                  </td>
                </tr>

                {/* Add-ons Rows */}
                {quote.addons && quote.addons.map(addon => {
                  const addonName = getFeatureName(addon.featureId);
                  const addonSeats = addon.seats !== null ? addon.seats : quote.seats;
                  const isPerSeat = addon.pricingModel === 'PER_SEAT_MONTHLY';
                  const isPercentage = addon.pricingModel === 'PERCENT_OF_PRODUCT_COST';
                  const isFixed = addon.pricingModel === 'FIXED_MONTHLY';

                  let calculationStr = '';
                  let amount = Number(addon.calculatedCostMonth) * termMonths;

                  if (isFixed) {
                    calculationStr = `${formatCurrency(Number(addon.value))}/month × ${termMonths} months`;
                  } else if (isPerSeat) {
                    calculationStr = `${addonSeats} seats × ${formatCurrency(Number(addon.value))}/seat/mo × ${termMonths} months`;
                  } else if (isPercentage) {
                    calculationStr = `${addon.value}% of base product cost (${formatCurrency(Number(quote.calculatedBaseCostMonth))}/mo) × ${termMonths} months`;
                  }

                  return (
                    <tr key={addon.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: '0.9rem' }}>
                      <td style={{ padding: '1.25rem 0.5rem' }}>
                        <div style={{ fontWeight: 700, color: '#fff' }}>Add-on: {addonName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {isFixed && 'Fixed Rate Add-on'}
                          {isPerSeat && 'Per-Seat Add-on'}
                          {isPercentage && 'Product Percentage Add-on'}
                        </div>
                      </td>
                      <td style={{ padding: '1.25rem 0.5rem', color: '#94a3b8', fontSize: '0.85rem', lineHeight: '1.4' }}>
                        <div>{calculationStr}</div>
                        {isPerSeat && addon.seats !== null && addon.seats !== quote.seats && (
                          <div style={{ fontSize: '0.75rem', color: '#f59e0b', marginTop: '0.15rem' }}>
                            Configured with independent seat count ({addonSeats} seats) than base product ({quote.seats} seats)
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '1.25rem 0.5rem', textAlign: 'right', fontWeight: 700, color: '#fff' }}>
                        {formatCurrency(amount)}
                      </td>
                    </tr>
                  );
                })}

                {/* Subtotal Row */}
                {Number(quote.manualDiscountPercent) > 0 && (
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: '0.9rem' }}>
                    <td style={{ padding: '1.25rem 0.5rem', fontWeight: 700, color: '#94a3b8' }}>Subtotal</td>
                    <td style={{ padding: '1.25rem 0.5rem', color: '#64748b', fontSize: '0.85rem' }}>Base product and active add-ons sum before client discount</td>
                    <td style={{ padding: '1.25rem 0.5rem', textAlign: 'right', fontWeight: 700, color: '#94a3b8' }}>
                      {formatCurrency(subtotalBeforeManualDiscount * termMonths)}
                    </td>
                  </tr>
                )}

                {/* Manual Discount Row */}
                {Number(quote.manualDiscountPercent) > 0 && (
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: '0.9rem', color: '#10b981' }}>
                    <td style={{ padding: '1.25rem 0.5rem', fontWeight: 700 }}>Client Discount</td>
                    <td style={{ padding: '1.25rem 0.5rem', fontSize: '0.85rem' }}>
                      {Number(quote.manualDiscountPercent)}% overall discount applied to proposal
                    </td>
                    <td style={{ padding: '1.25rem 0.5rem', textAlign: 'right', fontWeight: 700 }}>
                      -{formatCurrency((subtotalBeforeManualDiscount * (Number(quote.manualDiscountPercent) / 100)) * termMonths)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals Section */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '2px solid rgba(255,255,255,0.08)', paddingTop: '2rem' }}>
            <div style={{ width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                <span style={{ color: '#94a3b8' }}>Base Monthly Investment:</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>{formatCurrency(Number(quote.totalMonthlyCost))}/mo</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                <span style={{ color: '#94a3b8' }}>Contract Duration:</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>{termMonths} months</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)', padding: '1rem', borderRadius: '10px' }}>
                <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#fff' }}>Total Contract Value:</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#8b5cf6' }}>
                  {formatCurrency(Number(quote.totalContractValue))}
                </span>
              </div>
            </div>
          </div>

          {/* Note Footer */}
          <div style={{ marginTop: '4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.5rem', fontSize: '0.8rem', color: '#64748b', textAlign: 'center' }}>
            This pricing quote is generated automatically from Acme Analytics Client SaaS Catalog. 
            All rates are in USD. Prices exclude applicable taxes. 
            To accept this proposal, please contact your sales representative.
          </div>

        </div>

      </div>
    </div>
  );
}
