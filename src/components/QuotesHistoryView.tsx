'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface SavedQuoteAddon {
  id: number;
  quoteId: number;
  featureId: number;
  pricingModel: string;
  value: number;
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
  calculatedBaseCostMonth: number;
  totalAddonCostMonth: number;
  totalMonthlyCost: number;
  totalContractValue: number;
  createdAt: string | Date;
  addons: SavedQuoteAddon[];
}

interface Catalog {
  products: Array<{
    id: number;
    name: string;
    tiers: Array<{ id: number; name: string }>;
  }>;
  features: Array<{ id: number; name: string; code: string }>;
  termDiscounts: Array<{ id: number; termLength: string; months: number }>;
}

interface QuotesHistoryViewProps {
  catalog: Catalog;
}

export default function QuotesHistoryView({ catalog }: QuotesHistoryViewProps) {
  const { products, features, termDiscounts } = catalog;

  const [quotes, setQuotes] = useState<SavedQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedQuote, setSelectedQuote] = useState<SavedQuote | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  // Fetch quotes on mount
  const fetchQuotes = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/quotes');
      const result = await response.json();
      if (result.data) {
        setQuotes(result.data);
      } else {
        setError(result.error || 'Failed to fetch quotes.');
      }
    } catch (err) {
      setError('Network error. Could not connect to API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  // Delete handler
  const handleDeleteQuote = async (id: number) => {
    if (!confirm('Are you sure you want to delete this quote?')) return;

    try {
      const response = await fetch(`/api/quotes/${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (result.success) {
        setQuotes(prev => prev.filter(q => q.id !== id));
        if (selectedQuote?.id === id) {
          setSelectedQuote(null);
        }
      } else {
        alert('Failed to delete quote: ' + result.error);
      }
    } catch (err) {
      alert('Network error while deleting quote.');
    }
  };

  const getProductName = (id: number) => products.find(p => p.id === id)?.name || 'SaaS Product';
  const getTierName = (productId: number, tierId: number) => {
    const prod = products.find(p => p.id === productId);
    return prod?.tiers.find(t => t.id === tierId)?.name || 'Tier';
  };
  const getTermName = (id: number) => termDiscounts.find(t => t.id === id)?.termLength || 'Term';
  const getFeatureName = (id: number) => features.find(f => f.id === id)?.name || 'Add-on';

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  const formatDate = (dateStr: string | Date) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Filtered quotes list
  const filteredQuotes = quotes.filter(q =>
    q.clientName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Generate Proposal Markdown Text
  const generateMarkdownProposal = (quote: SavedQuote) => {
    const prodName = getProductName(quote.productId);
    const tierName = getTierName(quote.productId, quote.tierId);
    const termName = getTermName(quote.termId);

    const lines = [
      `# Pricing Proposal for ${quote.clientName}`,
      `Generated: ${formatDate(quote.createdAt)}`,
      `Product: ${prodName} (${tierName} Tier)`,
      `Seats: ${quote.seats}`,
      `Contract Term: ${termName}`,
      `-----------------------------------------`,
      `Cost Summary:`,
      `- Base Price per Seat: ${formatCurrency(Number(quote.baseCostPerSeatMonth))}/seat/mo`,
      `- Applied Term Discount: ${Number(quote.discountPercentApplied)}%`,
      `- Discounted Per-Seat Price: ${formatCurrency(Number(quote.baseCostPerSeatMonth) * (1 - Number(quote.discountPercentApplied) / 100))}/seat/mo`,
      `- Base Product Subtotal: ${formatCurrency(Number(quote.calculatedBaseCostMonth))}/mo`,
    ];

    if (quote.addons && quote.addons.length > 0) {
      lines.push('');
      lines.push('Selected Add-ons:');
      quote.addons.forEach(a => {
        const featName = getFeatureName(a.featureId);
        let detailText = '';
        if (a.pricingModel === 'PER_SEAT_MONTHLY') {
          detailText = `(${formatCurrency(Number(a.value))}/seat/mo, scales)`;
        } else if (a.pricingModel === 'FIXED_MONTHLY') {
          detailText = `(${formatCurrency(Number(a.value))}/mo flat rate)`;
        } else if (a.pricingModel === 'PERCENT_OF_PRODUCT_COST') {
          detailText = `(${a.value}% of base product cost)`;
        }
        lines.push(`- ${featName}: ${formatCurrency(Number(a.calculatedCostMonth))}/mo ${detailText}`);
      });
      lines.push(`- Add-ons Subtotal: ${formatCurrency(Number(quote.totalAddonCostMonth))}/mo`);
    }

    lines.push(`-----------------------------------------`);
    lines.push(`Total Monthly Investment: ${formatCurrency(Number(quote.totalMonthlyCost))}/mo`);
    lines.push(`Total Contract Value (TCV): ${formatCurrency(Number(quote.totalContractValue))} (over ${quote.addons && termDiscounts.find(t => t.id === quote.termId)?.months || 1} months)`);
    lines.push('');
    lines.push(`Thank you for your business!`);

    return lines.join('\n');
  };

  const handleCopyProposal = (quote: SavedQuote) => {
    const md = generateMarkdownProposal(quote);
    navigator.clipboard.writeText(md);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="fade-in">
      <header style={{ marginBottom: '2rem' }}>
        <h1>Saved Quotes</h1>
        <p>Browse saved customer configurations, view itemized calculations, and export pricing proposals.</p>
      </header>

      <div className="grid-cols-3" style={{ gridTemplateColumns: '2fr 1.2fr', gap: '2rem', alignItems: 'flex-start' }}>
        {/* Left: Quotes List Table */}
        <div className="card" style={{ padding: '1.5rem 1rem' }}>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', padding: '0 0.5rem' }}>
            <input
              type="text"
              placeholder="Search by client name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              style={{ flexGrow: 1 }}
            />
            <button className="btn btn-secondary" onClick={fetchQuotes} title="Refresh list">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            </button>
          </div>

          {loading ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Loading saved quotes...</p>
          ) : error ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--accent-danger)' }}>{error}</p>
          ) : filteredQuotes.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              {searchQuery ? 'No matching quotes found.' : 'No saved quotes yet. Go to Quote Calculator to generate one.'}
            </p>
          ) : (
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Tier & Seats</th>
                  <th>Monthly Total</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.map(q => (
                  <tr
                    key={q.id}
                    onClick={() => setSelectedQuote(q)}
                    style={{
                      cursor: 'pointer',
                      background: selectedQuote?.id === q.id ? 'rgba(255,255,255,0.02)' : '',
                    }}
                  >
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{q.clientName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(q.createdAt)}</div>
                    </td>
                    <td>
                      <div style={{ color: 'var(--text-primary)' }}>
                        {getTierName(q.productId, q.tierId)}
                      </div>
                      <div style={{ fontSize: '0.8rem' }}>
                        {q.seats} seats ({getTermName(q.termId)})
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--accent-info)' }}>
                        {formatCurrency(Number(q.totalMonthlyCost))}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        TCV: {formatCurrency(Number(q.totalContractValue))}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <Link
                          href={`/quote/${q.id}`}
                          target="_blank"
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', borderRadius: '4px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff' }}
                          title="View Public Quote"
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                            <polyline points="15 3 21 3 21 9" />
                            <line x1="10" y1="14" x2="21" y2="3" />
                          </svg>
                        </Link>

                        <button
                          className="btn btn-danger"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', borderRadius: '4px' }}
                          onClick={() => handleDeleteQuote(q.id)}
                          title="Delete Quote"
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            <line x1="10" y1="11" x2="10" y2="17" />
                            <line x1="14" y1="11" x2="14" y2="17" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Right: Quote Details & Export proposals */}
        <div>
          {selectedQuote ? (
            <div className="card" style={{ borderLeft: '4px solid var(--accent-info)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', marginBottom: '0.25rem' }}>{selectedQuote.clientName}</h2>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Configured on {formatDate(selectedQuote.createdAt)}
                </div>
              </div>

              {/* Line-item details */}
              <div style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  Configuration Overview
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Product Offered:</span>
                    <span style={{ fontWeight: 600, color: '#fff' }}>{getProductName(selectedQuote.productId)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Product Tier:</span>
                    <span style={{ fontWeight: 600, color: '#fff' }}>{getTierName(selectedQuote.productId, selectedQuote.tierId)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>User Seats Count:</span>
                    <span style={{ fontWeight: 600, color: '#fff' }}>{selectedQuote.seats} seats</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Term Length:</span>
                    <span style={{ fontWeight: 600, color: '#fff' }}>{getTermName(selectedQuote.termId)}</span>
                  </div>
                </div>
              </div>

              {/* Costs Breakdown */}
              <div style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  Pricing Line-Items
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Base Seat Price:</span>
                    <span>{formatCurrency(Number(selectedQuote.baseCostPerSeatMonth))}/seat/mo</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Term Length Discount:</span>
                    <span style={{ color: 'var(--accent-success)' }}>-{Number(selectedQuote.discountPercentApplied)}%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>Product Seat Subtotal:</span>
                    <span>{formatCurrency(Number(selectedQuote.calculatedBaseCostMonth))}/mo</span>
                  </div>

                  {selectedQuote.addons && selectedQuote.addons.length > 0 && (
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Add-on Costs</div>
                      {selectedQuote.addons.map(a => (
                        <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>• {getFeatureName(a.featureId)}</span>
                          <span>{formatCurrency(Number(a.calculatedCostMonth))}/mo</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, borderTop: '1px dashed var(--border-light)', paddingTop: '0.25rem' }}>
                        <span>Add-ons Subtotal:</span>
                        <span>{formatCurrency(Number(selectedQuote.totalAddonCostMonth))}/mo</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* TCV & Investment */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 700 }}>Total Monthly:</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-info)' }}>
                    {formatCurrency(Number(selectedQuote.totalMonthlyCost))}/mo
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, background: 'rgba(255,255,255,0.02)', padding: '0.5rem', borderRadius: '4px' }}>
                  <span>Contract Value (TCV):</span>
                  <span style={{ color: 'var(--accent-primary)' }}>
                    {formatCurrency(Number(selectedQuote.totalContractValue))}
                  </span>
                </div>
              </div>

              {/* Copy Links & Share */}
              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                
                {/* Copy Markdown */}
                <button
                  className="btn btn-secondary"
                  style={{ width: '100%', justifyContent: 'center', gap: '0.5rem' }}
                  onClick={() => handleCopyProposal(selectedQuote)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  Copy Markdown Proposal
                </button>

                {/* Copy Public Link */}
                <button
                  className={`btn ${copySuccess ? 'btn-secondary' : 'btn-primary'}`}
                  style={{ width: '100%', justifyContent: 'center', gap: '0.5rem', background: copySuccess ? 'rgba(16,185,129,0.1)' : '', color: copySuccess ? 'var(--accent-success)' : '' }}
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/quote/${selectedQuote.id}`;
                    navigator.clipboard.writeText(shareUrl);
                    setCopySuccess(true);
                    setTimeout(() => setCopySuccess(false), 2000);
                  }}
                >
                  {copySuccess ? (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Link Copied!
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                      Copy Shareable URL
                    </>
                  )}
                </button>

                {/* Open in New Tab */}
                <Link
                  href={`/quote/${selectedQuote.id}`}
                  target="_blank"
                  className="btn btn-secondary"
                  style={{ width: '100%', justifyContent: 'center', gap: '0.5rem', textDecoration: 'none', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-light)', color: 'var(--text-primary)' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                  View Public Proposal
                </Link>
              </div>
            </div>
          ) : (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', textAlign: 'center' }}>
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <h3>Quote Details</h3>
              <p style={{ fontSize: '0.85rem', marginTop: '0.5rem', maxWidth: '240px' }}>
                Select a quote from the history log to inspect the detailed itemizations and copy proposals.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
