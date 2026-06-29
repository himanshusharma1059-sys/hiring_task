'use client';

import React, { useState, useEffect } from 'react';
import { calculateBaseCost, calculateAddonCost, calculateTotalMonthlyCost, calculateTotalContractValue } from '@/lib/pricing';

interface Feature {
  id: number;
  name: string;
  code: string;
  description: string | null;
}

interface ProductTier {
  id: number;
  productId: number;
  name: string;
  basePrice: number;
  description: string | null;
}

interface Product {
  id: number;
  name: string;
  description: string | null;
  tiers: ProductTier[];
}

interface FeatureAvailability {
  id: number;
  tierId: number;
  featureId: number;
  availability: 'INCLUDED' | 'ADD_ON' | 'NOT_AVAILABLE';
}

interface AddonPricing {
  id: number;
  tierId: number;
  featureId: number;
  pricingModel: 'PER_SEAT_MONTHLY' | 'FIXED_MONTHLY' | 'PERCENT_OF_PRODUCT_COST';
  value: number;
}

interface TermDiscount {
  id: number;
  termLength: string;
  discountPercent: number;
  months: number;
}

interface Catalog {
  products: Product[];
  features: Feature[];
  availability: FeatureAvailability[];
  addonPricing: AddonPricing[];
  termDiscounts: TermDiscount[];
}

interface CalculatorViewProps {
  catalog: Catalog;
  refreshCatalog: () => void;
  setView: (view: 'quotes' | 'calculator' | 'admin') => void;
}

export default function CalculatorView({ catalog, refreshCatalog, setView }: CalculatorViewProps) {
  const { products, features, availability, addonPricing, termDiscounts } = catalog;

  // Selected state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedTier, setSelectedTier] = useState<ProductTier | null>(null);
  const [seats, setSeats] = useState<number>(10);
  const [selectedTerm, setSelectedTerm] = useState<TermDiscount | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<Record<number, boolean>>({}); // featureId -> selected
  const [addonSeats, setAddonSeats] = useState<Record<number, number>>({}); // featureId -> seats
  const [manualDiscount, setManualDiscount] = useState<number>(0);
  const [clientName, setClientName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Initialize selections
  useEffect(() => {
    if (products.length > 0) {
      // Keep previous product selection if it exists, otherwise default to first
      const currentProdId = selectedProduct?.id;
      const foundProd = currentProdId ? products.find(p => p.id === currentProdId) : null;
      const targetProd = foundProd || products[0];
      
      setSelectedProduct(targetProd);
      if (targetProd.tiers && targetProd.tiers.length > 0) {
        // Default to Growth tier if available, otherwise first
        const currentTierName = selectedTier?.name;
        const foundTier = currentTierName ? targetProd.tiers.find(t => t.name === currentTierName) : null;
        if (!foundTier) {
          const growthTier = targetProd.tiers.find(t => t.name.toLowerCase() === 'growth');
          setSelectedTier(growthTier || targetProd.tiers[0]);
        }
      }
    }
    if (termDiscounts.length > 0 && !selectedTerm) {
      const annualTerm = termDiscounts.find(t => t.termLength.toLowerCase() === 'annual');
      setSelectedTerm(annualTerm || termDiscounts[0]);
    }
  }, [catalog]);

  // Reset selected add-ons when tier changes
  useEffect(() => {
    setSelectedAddons({});
    setAddonSeats({});
    setSaveMessage(null);
  }, [selectedTier]);

  const handleProductChange = (productId: number) => {
    const prod = products.find(p => p.id === productId);
    if (prod) {
      setSelectedProduct(prod);
      if (prod.tiers && prod.tiers.length > 0) {
        const growthTier = prod.tiers.find(t => t.name.toLowerCase() === 'growth');
        setSelectedTier(growthTier || prod.tiers[0]);
      } else {
        setSelectedTier(null);
      }
    }
  };

  if (!selectedProduct || !selectedTier || !selectedTerm) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <p>Loading pricing calculator data...</p>
      </div>
    );
  }

  // Filter availability and add-ons for the current tier
  const tierAvailability = availability.filter(a => a.tierId === selectedTier.id);

  // Helper to check availability type of a feature
  const getFeatureAvail = (featureId: number) => {
    const record = tierAvailability.find(a => a.featureId === featureId);
    return record ? record.availability : 'NOT_AVAILABLE';
  };

  // Helper to get add-on pricing configuration
  const getAddonPricingDetails = (featureId: number) => {
    return addonPricing.find(ap => ap.tierId === selectedTier.id && ap.featureId === featureId);
  };

  // Calculations
  const basePricePerSeat = Number(selectedTier.basePrice);
  const discountPercent = Number(selectedTerm.discountPercent);
  
  // Calculate base monthly cost via pricing utility
  const calculatedBaseCostMonth = calculateBaseCost(basePricePerSeat, seats, discountPercent);
  const discountedSeatPrice = basePricePerSeat * (1 - discountPercent / 100);

  // Add-on Cost Calculations using pricing utility
  let totalAddonCostMonth = 0;
  const calculatedAddonsList = features
    .filter(f => getFeatureAvail(f.id) === 'ADD_ON' && selectedAddons[f.id])
    .map(f => {
      const details = getAddonPricingDetails(f.id);
      let cost = 0;
      const seatsForAddon = addonSeats[f.id] !== undefined ? addonSeats[f.id] : seats;
      if (details) {
        cost = calculateAddonCost(details.pricingModel, Number(details.value), seatsForAddon, calculatedBaseCostMonth);
      }
      totalAddonCostMonth += cost;
      return {
        featureId: f.id,
        name: f.name,
        pricingModel: details?.pricingModel || 'FIXED_MONTHLY',
        value: details?.value || 0,
        seats: details?.pricingModel === 'PER_SEAT_MONTHLY' ? seatsForAddon : null,
        calculatedCostMonth: cost,
      };
    });

  // Calculate final costs including manual discounts
  const totalMonthlyCost = calculateTotalMonthlyCost(calculatedBaseCostMonth, calculatedAddonsList.map(a => a.calculatedCostMonth), manualDiscount);
  const totalContractValue = calculateTotalContractValue(totalMonthlyCost, selectedTerm.months);
  const avgCostPerSeatMonth = seats > 0 ? totalMonthlyCost / seats : 0;

  // Handlers
  const handleToggleAddon = (featureId: number) => {
    setSelectedAddons(prev => ({
      ...prev,
      [featureId]: !prev[featureId],
    }));
  };

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setSaveMessage({ type: 'error', text: 'Please enter a client name.' });
      return;
    }

    setIsSaving(true);
    setSaveMessage(null);

    try {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: clientName.trim(),
          productId: selectedProduct.id,
          tierId: selectedTier.id,
          seats,
          termId: selectedTerm.id,
          baseCostPerSeatMonth: basePricePerSeat,
          discountPercentApplied: discountPercent,
          manualDiscountPercent: manualDiscount,
          calculatedBaseCostMonth,
          totalAddonCostMonth,
          totalMonthlyCost,
          totalContractValue,
          addons: calculatedAddonsList,
        }),
      });

      const result = await response.json();
      if (result.success) {
        setSaveMessage({ type: 'success', text: 'Quote saved successfully!' });
        setClientName('');
        // Wait a second, refresh parent catalog or transition to Quotes list
        setTimeout(() => {
          setView('quotes');
        }, 1200);
      } else {
        setSaveMessage({ type: 'error', text: result.error || 'Failed to save quote.' });
      }
    } catch (err: any) {
      setSaveMessage({ type: 'error', text: 'Network error. Could not connect to API.' });
    } finally {
      setIsSaving(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="fade-in">
      <header style={{ marginBottom: '2rem' }}>
        <h1>Pricing Calculator</h1>
        <p>Dynamically build quotes and visualize product costs for prospects.</p>
      </header>

      <div className="grid-cols-3" style={{ gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        {/* Left Side: Inputs and Configuration */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Card 1: Tier Selection & Seats */}
          <div className="card">
            {products.length > 1 && (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="quote-product-select" className="form-label">Select Product</label>
                <select
                  id="quote-product-select"
                  value={selectedProduct.id}
                  onChange={(e) => handleProductChange(Number(e.target.value))}
                  className="form-input"
                  style={{ background: 'rgba(30,41,59,0.4)', border: '1px solid rgba(255,255,255,0.05)', color: '#fff' }}
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id} style={{ background: '#1e293b' }}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">1. Select Product Tier</label>
              <div className="grid-cols-3" style={{ gap: '1rem' }}>
                {selectedProduct.tiers.map(t => (
                  <button
                    key={t.id}
                    className={`btn ${selectedTier.id === t.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{
                      flexDirection: 'column',
                      height: 'auto',
                      padding: '1.25rem 1rem',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                    }}
                    onClick={() => setSelectedTier(t)}
                  >
                    <span style={{ fontSize: '1.1rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                      {t.name}
                    </span>
                    <span style={{ fontSize: '0.8rem', opacity: 0.8, display: 'block', marginBottom: '0.75rem' }}>
                      {t.description}
                    </span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 'auto' }}>
                      {formatCurrency(Number(t.basePrice))}
                      <span style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.6 }}>/seat/mo</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>2. Set Seat Count</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={seats}
                    onChange={(e) => setSeats(Math.max(1, parseInt(e.target.value) || 1))}
                    className="form-input"
                    style={{ width: '80px', padding: '0.25rem 0.5rem', textAlign: 'center' }}
                  />
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>seats</span>
                </div>
              </div>
              <div className="slider-container">
                <input
                  type="range"
                  min="1"
                  max="200"
                  value={seats > 200 ? 200 : seats}
                  onChange={(e) => setSeats(parseInt(e.target.value))}
                  className="slider-track"
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  <span>1 seat</span>
                  <span>100 seats</span>
                  <span>200+ seats</span>
                </div>
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '2rem', marginBottom: 0 }}>
              <label className="form-label">3. Contract Term Length</label>
              <div className="segment-btn-group">
                {termDiscounts.map(td => (
                  <button
                    key={td.id}
                    className={`segment-btn ${selectedTerm.id === td.id ? 'active' : ''}`}
                    onClick={() => setSelectedTerm(td)}
                  >
                    {td.termLength}
                    {Number(td.discountPercent) > 0 && (
                      <span
                        style={{
                          marginLeft: '0.5rem',
                          background: 'rgba(16, 185, 129, 0.2)',
                          color: 'var(--accent-success)',
                          fontSize: '0.7rem',
                          padding: '0.1rem 0.35rem',
                          borderRadius: '4px',
                        }}
                      >
                        -{Number(td.discountPercent)}%
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card 2: Features List & Add-on selector */}
          <div className="card">
            <h3 style={{ marginBottom: '1.25rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem' }}>
              Feature Availability Matrix ({selectedTier.name} Tier)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {features.map(f => {
                const avail = getFeatureAvail(f.id);
                const pricing = getAddonPricingDetails(f.id);

                return (
                  <div
                    key={f.id}
                    className="toggle-item"
                    style={{
                      borderColor: avail === 'ADD_ON' && selectedAddons[f.id] ? 'rgba(139, 92, 246, 0.4)' : '',
                      background: avail === 'ADD_ON' && selectedAddons[f.id] ? 'rgba(139, 92, 246, 0.03)' : '',
                    }}
                  >
                    <div style={{ flexGrow: 1, paddingRight: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{f.name}</span>
                        {avail === 'INCLUDED' && <span className="badge badge-included">Included</span>}
                        {avail === 'NOT_AVAILABLE' && <span className="badge badge-not-available">Not Available</span>}
                        {avail === 'ADD_ON' && <span className="badge badge-addon">Paid Add-on</span>}
                      </div>
                      <p style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>{f.description}</p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: '150px', justifyContent: 'flex-end' }}>
                      {avail === 'ADD_ON' && pricing && (
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-warning)' }}>
                            {pricing.pricingModel === 'PER_SEAT_MONTHLY' && `${formatCurrency(Number(pricing.value))}/seat/mo`}
                            {pricing.pricingModel === 'FIXED_MONTHLY' && `${formatCurrency(Number(pricing.value))}/mo`}
                            {pricing.pricingModel === 'PERCENT_OF_PRODUCT_COST' && `${pricing.value}% of base`}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {pricing.pricingModel === 'PER_SEAT_MONTHLY' && 'Scales with seats'}
                            {pricing.pricingModel === 'FIXED_MONTHLY' && 'Flat monthly charge'}
                            {pricing.pricingModel === 'PERCENT_OF_PRODUCT_COST' && 'Percentage of tier cost'}
                          </span>
                        </div>
                      )}

                      {avail === 'ADD_ON' && (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                          <label className="toggle-switch" style={{ margin: 0 }}>
                            <input
                              type="checkbox"
                              checked={!!selectedAddons[f.id]}
                              onChange={() => handleToggleAddon(f.id)}
                            />
                            <span className="toggle-slider" />
                          </label>
                          {selectedAddons[f.id] && pricing && pricing.pricingModel === 'PER_SEAT_MONTHLY' && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.25rem' }}>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Seats:</span>
                              <input
                                type="number"
                                min="1"
                                value={addonSeats[f.id] !== undefined ? addonSeats[f.id] : seats}
                                onChange={(e) => {
                                  const val = Math.max(1, parseInt(e.target.value) || 1);
                                  setAddonSeats(prev => ({ ...prev, [f.id]: val }));
                                }}
                                className="form-input"
                                style={{ width: '60px', padding: '0.15rem 0.25rem', fontSize: '0.75rem', textAlign: 'center', height: 'auto' }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Quote Breakdown & Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Card: Calculation Breakdown */}
          <div className="card" style={{ borderLeft: '4px solid var(--accent-primary)', position: 'sticky', top: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifySelf: 'space-between', width: '100%' }}>
              <span>Quote Breakdown</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>USD</span>
            </h3>

            {/* Calculations List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span>Base Per Seat:</span>
                <span style={{ fontWeight: 600 }}>{formatCurrency(basePricePerSeat)}/mo</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span>Term Discount:</span>
                <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>-{discountPercent}%</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span>Discounted Seat Cost:</span>
                <span style={{ fontWeight: 600 }}>{formatCurrency(discountedSeatPrice)}/mo</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', fontWeight: 700, color: '#fff', background: 'rgba(255,255,255,0.02)', padding: '0.5rem', borderRadius: '4px' }}>
                <span>Product Base Subtotal ({seats} seats):</span>
                <span>{formatCurrency(calculatedBaseCostMonth)}/mo</span>
              </div>

              {/* Selected Add-ons Breakdown */}
              {calculatedAddonsList.length > 0 && (
                <div style={{ marginTop: '0.5rem' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    Active Add-ons
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {calculatedAddonsList.map(a => (
                      <div key={a.featureId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span style={{ color: 'var(--accent-warning)' }}>•</span> {a.name}
                          {a.seats !== null && ` (${a.seats} seats)`}
                        </span>
                        <span>{formatCurrency(a.calculatedCostMonth)}/mo</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, borderTop: '1px dashed var(--border-light)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                      <span>Total Add-ons Subtotal:</span>
                      <span>{formatCurrency(totalAddonCostMonth)}/mo</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Discount Form Group */}
            <div style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '1.25rem', paddingTop: '0.5rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label htmlFor="manual-discount-val" className="form-label" style={{ marginBottom: 0 }}>Apply Custom Quote Discount</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <input
                      id="manual-discount-val"
                      type="number"
                      min="0"
                      max="99"
                      value={manualDiscount || ''}
                      onChange={(e) => setManualDiscount(Math.min(99, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="form-input"
                      style={{ width: '60px', padding: '0.25rem 0.5rem', textAlign: 'center' }}
                    />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Totals Section */}
            <div style={{ padding: '1.25rem 0 1rem 0' }}>
              {manualDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--accent-success)', fontWeight: 600 }}>
                  <span>Quote Discount:</span>
                  <span>-{manualDiscount}%</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '1rem', fontWeight: 600 }}>Monthly Total:</span>
                <span style={{ fontSize: '1.75rem', fontWeight: 800, background: 'var(--gradient-brand)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  {formatCurrency(totalMonthlyCost)}<span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/mo</span>
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                <span>Contract Term:</span>
                <span>{selectedTerm.termLength} ({selectedTerm.months} mos)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                <span>Avg Per Seat Cost:</span>
                <span>{formatCurrency(avgCostPerSeatMonth)}/mo</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.1rem', fontWeight: 700, color: '#fff', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
                <span>Total Contract Value (TCV):</span>
                <span style={{ color: 'var(--accent-info)' }}>{formatCurrency(totalContractValue)}</span>
              </div>
            </div>

            {/* Save Form */}
            <form onSubmit={handleSaveQuote} style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginTop: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="client-name">Save Quote For Client</label>
                <input
                  id="client-name"
                  type="text"
                  placeholder="e.g. Acme Corporation"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="form-input"
                  disabled={isSaving}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                disabled={isSaving}
              >
                {isSaving ? 'Saving Quote...' : 'Save Quote to History'}
              </button>

              {saveMessage && (
                <div
                  style={{
                    marginTop: '1rem',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.85rem',
                    textAlign: 'center',
                    background: saveMessage.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    color: saveMessage.type === 'success' ? 'var(--accent-success)' : 'var(--accent-danger)',
                    border: saveMessage.type === 'success' ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid rgba(239, 68, 68, 0.2)',
                  }}
                >
                  {saveMessage.text}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
