'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import CalculatorView from '@/components/CalculatorView';
import AdminView from '@/components/AdminView';
import QuotesHistoryView from '@/components/QuotesHistoryView';

type ViewType = 'calculator' | 'admin' | 'quotes';

export default function Home() {
  const [currentView, setView] = useState<ViewType>('calculator');
  const [catalog, setCatalog] = useState<any>(null);
  const [dbMode, setDbMode] = useState<string>('in-memory');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCatalog = async () => {
    try {
      const response = await fetch('/api/catalog');
      const result = await response.json();
      if (result.catalog) {
        setCatalog(result.catalog);
        setDbMode(result.mode);
      } else {
        setError(result.error || 'Failed to fetch pricing catalog.');
      }
    } catch (err) {
      setError('Network error. Could not connect to API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  return (
    <div className="app-container">
      {/* Decorative background glow */}
      <div className="glow-effect" />

      <Sidebar currentView={currentView} setView={setView} dbMode={dbMode} />

      <main className="main-content">
        {loading ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              height: '80vh',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                border: '4px solid var(--border-light)',
                borderTopColor: 'var(--accent-primary)',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                marginBottom: '1rem',
              }}
            />
            <p style={{ color: 'var(--text-secondary)' }}>Loading SaaS Catalog System...</p>
            <style jsx global>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        ) : error ? (
          <div
            className="card"
            style={{
              maxWidth: '500px',
              margin: '10vh auto',
              textAlign: 'center',
              borderLeft: '4px solid var(--accent-danger)',
            }}
          >
            <h2 style={{ color: 'var(--accent-danger)' }}>Initialization Error</h2>
            <p style={{ margin: '1rem 0' }}>{error}</p>
            <button className="btn btn-primary" onClick={fetchCatalog}>
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {currentView === 'calculator' && (
              <CalculatorView catalog={catalog} refreshCatalog={fetchCatalog} setView={setView} />
            )}
            {currentView === 'admin' && (
              <AdminView catalog={catalog} refreshCatalog={fetchCatalog} />
            )}
            {currentView === 'quotes' && (
              <QuotesHistoryView catalog={catalog} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
