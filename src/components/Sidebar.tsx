'use client';

import React from 'react';

type ViewType = 'calculator' | 'admin' | 'quotes';

interface SidebarProps {
  currentView: ViewType;
  setView: (view: ViewType) => void;
  dbMode: string;
}

export default function Sidebar({ currentView, setView, dbMode }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
            <path d="M22 12A10 10 0 0 0 12 2v10z" />
          </svg>
          SaaS Cataloger
        </div>
        <div className="sidebar-subtitle">Acme Analytics</div>
      </div>

      <nav className="sidebar-menu">
        <button
          className={`sidebar-item ${currentView === 'calculator' ? 'active' : ''}`}
          onClick={() => setView('calculator')}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
            <line x1="9" y1="22" x2="9" y2="16" />
            <line x1="8" y1="6" x2="16" y2="6" />
            <line x1="16" y1="16" x2="16" y2="22" />
            <line x1="12" y1="16" x2="12" y2="22" />
            <line x1="4" y1="16" x2="20" y2="16" />
            <line x1="8" y1="11" x2="10" y2="11" />
            <line x1="14" y1="11" x2="16" y2="11" />
          </svg>
          Quote Calculator
        </button>

        <button
          className={`sidebar-item ${currentView === 'admin' ? 'active' : ''}`}
          onClick={() => setView('admin')}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="4" y1="21" x2="4" y2="14" />
            <line x1="4" y1="10" x2="4" y2="3" />
            <line x1="12" y1="21" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12" y2="3" />
            <line x1="20" y1="21" x2="20" y2="16" />
            <line x1="20" y1="12" x2="20" y2="3" />
            <line x1="1" y1="14" x2="7" y2="14" />
            <line x1="9" y1="8" x2="15" y2="8" />
            <line x1="17" y1="16" x2="23" y2="16" />
          </svg>
          Catalog Manager
        </button>

        <button
          className={`sidebar-item ${currentView === 'quotes' ? 'active' : ''}`}
          onClick={() => setView('quotes')}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          Saved Quotes
        </button>
      </nav>

      <div className="db-status-panel">
        <div className="db-status-label">Database Status</div>
        <div className="db-status-value">
          <span className={`status-dot ${dbMode === 'postgres' || dbMode === 'mysql' ? 'active' : 'warning'}`} />
          {dbMode === 'postgres' ? 'PostgreSQL DB' : dbMode === 'mysql' ? 'MySQL DB' : 'In-Memory Fallback'}
        </div>
      </div>
    </aside>
  );
}
