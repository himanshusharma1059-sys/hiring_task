'use client';

import React, { useState } from 'react';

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

interface Catalog {
  products: Array<{
    id: number;
    name: string;
    description: string | null;
    tiers: ProductTier[];
  }>;
  features: Feature[];
  availability: FeatureAvailability[];
  addonPricing: AddonPricing[];
  termDiscounts: any[];
}

interface AdminViewProps {
  catalog: Catalog;
  refreshCatalog: () => void;
}

export default function AdminView({ catalog, refreshCatalog }: AdminViewProps) {
  const { products, features, availability, addonPricing } = catalog;

  // Local UI state
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  // Sync selected product
  React.useEffect(() => {
    if (products.length > 0 && selectedProductId === null) {
      setSelectedProductId(products[0].id);
    }
  }, [products, selectedProductId]);

  const activeProductId = selectedProductId || (products[0]?.id ?? null);
  const activeProduct = products.find(p => p.id === activeProductId) || products[0];
  const tiers = activeProduct?.tiers || [];

  const [updatingCell, setUpdatingCell] = useState<{ featureId: number; tierId: number } | null>(null);
  const [editingAddon, setEditingAddon] = useState<AddonPricing | null>(null);
  const [isSavingAddon, setIsSavingAddon] = useState(false);
  const [addonMessage, setAddonMessage] = useState<string | null>(null);

  // Product Form State
  const [newProductName, setNewProductName] = useState('');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);

  // Tier Form State
  const [newTierName, setNewTierName] = useState('');
  const [newTierPrice, setNewTierPrice] = useState<number | ''>('');
  const [newTierDesc, setNewTierDesc] = useState('');
  const [isCreatingTier, setIsCreatingTier] = useState(false);
  const [tierError, setTierError] = useState<string | null>(null);

  // Feature Form State
  const [newFeatureName, setNewFeatureName] = useState('');
  const [newFeatureCode, setNewFeatureCode] = useState('');
  const [newFeatureDesc, setNewFeatureDesc] = useState('');
  const [isCreatingFeature, setIsCreatingFeature] = useState(false);
  const [featureError, setFeatureError] = useState<string | null>(null);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) return;
    setIsCreatingProduct(true);
    setProductError(null);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProductName.trim(), description: newProductDesc.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setNewProductName('');
        setNewProductDesc('');
        refreshCatalog();
        if (data.data?.id) {
          setSelectedProductId(data.data.id);
        }
      } else {
        setProductError(data.error || 'Failed to create product');
      }
    } catch (err) {
      setProductError('Network error');
    } finally {
      setIsCreatingProduct(false);
    }
  };

  const handleCreateTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTierName.trim() || !activeProductId || newTierPrice === '') return;
    setIsCreatingTier(true);
    setTierError(null);
    try {
      const res = await fetch('/api/admin/tiers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: activeProductId,
          name: newTierName.trim(),
          basePrice: Number(newTierPrice),
          description: newTierDesc.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNewTierName('');
        setNewTierPrice('');
        setNewTierDesc('');
        refreshCatalog();
      } else {
        setTierError(data.error || 'Failed to create tier');
      }
    } catch (err) {
      setTierError('Network error');
    } finally {
      setIsCreatingTier(false);
    }
  };

  const handleCreateFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeatureName.trim() || !newFeatureCode.trim()) return;
    setIsCreatingFeature(true);
    setFeatureError(null);
    try {
      const res = await fetch('/api/admin/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newFeatureName.trim(),
          code: newFeatureCode.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
          description: newFeatureDesc.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNewFeatureName('');
        setNewFeatureCode('');
        setNewFeatureDesc('');
        refreshCatalog();
      } else {
        setFeatureError(data.error || 'Failed to create feature');
      }
    } catch (err) {
      setFeatureError('Network error');
    } finally {
      setIsCreatingFeature(false);
    }
  };

  // Find availability status helper
  const getCellAvailability = (featureId: number, tierId: number) => {
    const record = availability.find(a => a.tierId === tierId && a.featureId === featureId);
    return record ? record.availability : 'NOT_AVAILABLE';
  };

  // Find addon pricing helper
  const getCellAddonPricing = (featureId: number, tierId: number) => {
    return addonPricing.find(ap => ap.tierId === tierId && ap.featureId === featureId);
  };

  // Handler for changing availability in the grid
  const handleAvailabilityChange = async (featureId: number, tierId: number, newAvail: string) => {
    setUpdatingCell({ featureId, tierId });
    try {
      const response = await fetch('/api/admin/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId,
          featureId,
          availability: newAvail,
        }),
      });

      const result = await response.json();
      if (result.success) {
        refreshCatalog();
      } else {
        alert('Failed to update availability: ' + result.error);
      }
    } catch (err) {
      alert('Network error while updating availability.');
    } finally {
      setUpdatingCell(null);
    }
  };

  // Handler for opening pricing model editor
  const handleOpenPricingEditor = (featureId: number, tierId: number) => {
    const current = getCellAddonPricing(featureId, tierId);
    if (current) {
      setEditingAddon({ ...current });
    } else {
      setEditingAddon({
        id: 0,
        tierId,
        featureId,
        pricingModel: 'FIXED_MONTHLY',
        value: 100,
      });
    }
    setAddonMessage(null);
  };

  // Handler for saving add-on pricing
  const handleSaveAddonPricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAddon) return;

    setIsSavingAddon(true);
    setAddonMessage(null);

    try {
      const response = await fetch('/api/admin/addon-pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: editingAddon.tierId,
          featureId: editingAddon.featureId,
          pricingModel: editingAddon.pricingModel,
          value: Number(editingAddon.value),
        }),
      });

      const result = await response.json();
      if (result.success) {
        setAddonMessage('Pricing configuration saved successfully!');
        refreshCatalog();
        setTimeout(() => setEditingAddon(null), 1000);
      } else {
        setAddonMessage('Error: ' + result.error);
      }
    } catch (err) {
      setAddonMessage('Network error while saving pricing.');
    } finally {
      setIsSavingAddon(false);
    }
  };

  const getFeatureName = (id: number) => features.find(f => f.id === id)?.name || '';
  const getTierName = (id: number) => tiers.find(t => t.id === id)?.name || '';

  return (
    <div className="fade-in">
      <header style={{ marginBottom: '2rem' }}>
        <h1>Catalog Manager</h1>
        <p>Edit SaaS tier offerings, adjust feature availability, and model complex add-on pricing rules.</p>
      </header>

      <div className="grid-cols-3" style={{ gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'flex-start' }}>
        {/* Left Side: Dynamic Feature Matrix Table */}
        <div className="card" style={{ padding: '1.5rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingLeft: '0.75rem', gap: '1rem', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Feature Availability Matrix</h2>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <label htmlFor="active-product-select" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Product:</label>
              <select
                id="active-product-select"
                value={activeProductId || ''}
                onChange={(e) => setSelectedProductId(Number(e.target.value))}
                className="form-input"
                style={{ width: '180px', padding: '0.35rem 0.5rem', fontSize: '0.85rem', background: 'rgba(30,41,59,0.4)', border: '1px solid rgba(255,255,255,0.05)', color: '#fff', height: 'auto', display: 'inline-block' }}
              >
                {products.map(p => (
                  <option key={p.id} value={p.id} style={{ background: '#1e293b' }}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <table className="catalog-table">
            <thead>
              <tr>
                <th style={{ width: '35%' }}>Feature</th>
                {tiers.map(t => (
                  <th key={t.id} style={{ textAlign: 'center' }}>
                    {t.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {features.map(f => (
                <tr key={f.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{f.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{f.description}</div>
                  </td>
                  {tiers.map(t => {
                    const avail = getCellAvailability(f.id, t.id);
                    const pricing = getCellAddonPricing(f.id, t.id);
                    const isUpdating = updatingCell?.featureId === f.id && updatingCell?.tierId === t.id;

                    return (
                      <td key={t.id} style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        {isUpdating ? (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Saving...</span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                            <select
                              value={avail}
                              onChange={(e) => handleAvailabilityChange(f.id, t.id, e.target.value)}
                              className="form-input"
                              style={{
                                width: '130px',
                                fontSize: '0.8rem',
                                padding: '0.25rem 0.5rem',
                                textAlign: 'center',
                                borderRadius: '4px',
                                border: '1px solid rgba(255,255,255,0.05)',
                                color:
                                  avail === 'INCLUDED'
                                    ? 'var(--accent-success)'
                                    : avail === 'ADD_ON'
                                    ? 'var(--accent-warning)'
                                    : 'var(--accent-danger)',
                                background: 'rgba(30, 41, 59, 0.4)',
                              }}
                            >
                              <option value="INCLUDED" style={{ color: 'var(--accent-success)', background: '#1e293b' }}>Included</option>
                              <option value="ADD_ON" style={{ color: 'var(--accent-warning)', background: '#1e293b' }}>Add-on</option>
                              <option value="NOT_AVAILABLE" style={{ color: 'var(--accent-danger)', background: '#1e293b' }}>Not Available</option>
                            </select>

                            {avail === 'ADD_ON' && (
                              <button
                                className="btn btn-secondary"
                                style={{
                                  padding: '0.15rem 0.4rem',
                                  fontSize: '0.7rem',
                                  borderRadius: '4px',
                                }}
                                onClick={() => handleOpenPricingEditor(f.id, t.id)}
                              >
                                {pricing ? (
                                  <span>
                                    {pricing.pricingModel === 'PER_SEAT_MONTHLY' && `$${pricing.value}/seat`}
                                    {pricing.pricingModel === 'FIXED_MONTHLY' && `$${pricing.value}/mo`}
                                    {pricing.pricingModel === 'PERCENT_OF_PRODUCT_COST' && `${pricing.value}% cost`}
                                  </span>
                                ) : (
                                  <span>Set Pricing</span>
                                )}
                                <svg
                                  width="10"
                                  height="10"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  style={{ marginLeft: '0.25rem' }}
                                >
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                  <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z" />
                                </svg>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right Side: Add-on Pricing Model Configurator Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {editingAddon ? (
            <div className="card" style={{ borderLeft: '4px solid var(--accent-warning)' }}>
              <h3 style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Configure Add-on Pricing</span>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                  onClick={() => setEditingAddon(null)}
                >
                  Cancel
                </button>
              </h3>

              <div style={{ marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Configuring add-on cost for feature:{' '}
                <strong style={{ color: '#fff' }}>{getFeatureName(editingAddon.featureId)}</strong> in tier:{' '}
                <strong style={{ color: '#fff' }}>{getTierName(editingAddon.tierId)}</strong>.
              </div>

              <form onSubmit={handleSaveAddonPricing}>
                <div className="form-group">
                  <label className="form-label">Pricing Model</label>
                  <select
                    value={editingAddon.pricingModel}
                    onChange={(e) =>
                      setEditingAddon({
                        ...editingAddon,
                        pricingModel: e.target.value as any,
                      })
                    }
                    className="form-input"
                  >
                    <option value="FIXED_MONTHLY">Fixed Monthly (Flat Rate)</option>
                    <option value="PER_SEAT_MONTHLY">Per Seat per Month (Scales)</option>
                    <option value="PERCENT_OF_PRODUCT_COST">% of Product Base Cost</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {editingAddon.pricingModel === 'PERCENT_OF_PRODUCT_COST' ? 'Percentage (%)' : 'Rate (USD $)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingAddon.value}
                    onChange={(e) =>
                      setEditingAddon({
                        ...editingAddon,
                        value: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="form-input"
                    required
                  />
                </div>

                {/* Example Explanations */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.01)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.85rem',
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                    marginBottom: '1.5rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>Pricing logic:</div>
                  {editingAddon.pricingModel === 'FIXED_MONTHLY' && (
                    <span>
                      Customers pay a flat fee of <strong>${editingAddon.value || 0}/month</strong>, regardless of the number of seats.
                    </span>
                  )}
                  {editingAddon.pricingModel === 'PER_SEAT_MONTHLY' && (
                    <span>
                      Customers pay <strong>${editingAddon.value || 0} per seat/month</strong>. Total scales dynamically as seat count increases (e.g. 10 seats = ${(editingAddon.value || 0) * 10}/mo).
                    </span>
                  )}
                  {editingAddon.pricingModel === 'PERCENT_OF_PRODUCT_COST' && (
                    <span>
                      Customers pay a surcharge equal to <strong>{editingAddon.value || 0}%</strong> of the product base cost (base seats rate after applying term discounts).
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={isSavingAddon}
                >
                  {isSavingAddon ? 'Saving...' : 'Save Pricing Rule'}
                </button>

                {addonMessage && (
                  <div
                    style={{
                      marginTop: '1rem',
                      padding: '0.5rem',
                      fontSize: '0.8rem',
                      borderRadius: '4px',
                      textAlign: 'center',
                      background: addonMessage.includes('Error') ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                      color: addonMessage.includes('Error') ? 'var(--accent-danger)' : 'var(--accent-success)',
                    }}
                  >
                    {addonMessage}
                  </div>
                )}
              </form>
            </div>
          ) : (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '200px', textAlign: 'center' }}>
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
              <h3>Pricing Detail Model</h3>
              <p style={{ fontSize: '0.85rem', marginTop: '0.5rem', maxWidth: '240px' }}>
                Select "Set Pricing" on any active Add-on in the matrix grid to customize its monthly pricing rule.
              </p>
            </div>
          )}

          {/* Card: Current Base Rates Summary */}
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Base Seat Rates</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {tiers.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>No tiers defined for this product yet.</p>
              ) : (
                tiers.map(t => (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                    <span style={{ fontWeight: 600 }}>{t.name} Tier:</span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                      {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(t.basePrice))}
                      <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>/seat/mo</span>
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Card: Manage Catalog Structure */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h3 style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem', margin: 0 }}>Catalog Actions</h3>
            
            {/* Create Product Form */}
            <form onSubmit={handleCreateProduct} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Create Product</div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  placeholder="Product Name (e.g. CRM Suite)"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  placeholder="Description (Optional)"
                  value={newProductDesc}
                  onChange={(e) => setNewProductDesc(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.4rem', justifyContent: 'center' }} disabled={isCreatingProduct}>
                {isCreatingProduct ? 'Creating...' : 'Add Product'}
              </button>
              {productError && <div style={{ color: 'var(--accent-danger)', fontSize: '0.75rem' }}>{productError}</div>}
            </form>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-light)', margin: 0 }} />

            {/* Create Tier Form */}
            <form onSubmit={handleCreateTier} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Add Tier to {activeProduct ? activeProduct.name : 'Product'}
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  placeholder="Tier Name (e.g. Enterprise)"
                  value={newTierName}
                  onChange={(e) => setNewTierName(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="number"
                  placeholder="Base Price ($ per seat/mo)"
                  value={newTierPrice}
                  onChange={(e) => setNewTierPrice(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  placeholder="Tier Description"
                  value={newTierDesc}
                  onChange={(e) => setNewTierDesc(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.4rem', justifyContent: 'center' }} disabled={isCreatingTier || !activeProductId}>
                {isCreatingTier ? 'Adding...' : 'Add Product Tier'}
              </button>
              {tierError && <div style={{ color: 'var(--accent-danger)', fontSize: '0.75rem' }}>{tierError}</div>}
            </form>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-light)', margin: 0 }} />

            {/* Create Feature Form */}
            <form onSubmit={handleCreateFeature} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Create Feature</div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  placeholder="Feature Name (e.g. Audit Logs)"
                  value={newFeatureName}
                  onChange={(e) => setNewFeatureName(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  placeholder="Unique Code (e.g. audit_logs)"
                  value={newFeatureCode}
                  onChange={(e) => setNewFeatureCode(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  placeholder="Feature Description"
                  value={newFeatureDesc}
                  onChange={(e) => setNewFeatureDesc(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.4rem', justifyContent: 'center' }} disabled={isCreatingFeature}>
                {isCreatingFeature ? 'Creating...' : 'Add Feature'}
              </button>
              {featureError && <div style={{ color: 'var(--accent-danger)', fontSize: '0.75rem' }}>{featureError}</div>}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
