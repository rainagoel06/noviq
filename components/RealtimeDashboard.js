'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function RealtimeDashboard({ initialUser, initialItems = [] }) {
  const [items, setItems] = useState(initialItems);
  const [lastSync, setLastSync] = useState(null);

  // Time of day greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = initialUser?.name ? initialUser.name.split(' ')[0] : 'Raina';

  // Real-time polling every 6 seconds to keep dashboard 100% updated live
  useEffect(() => {
    async function fetchLiveHistory() {
      try {
        const res = await fetch('/api/history');
        if (res.ok) {
          const data = await res.json();
          setItems(data.items || []);
          setLastSync(new Date().toLocaleTimeString());
        }
      } catch (e) {
        console.error('Failed to sync real-time dashboard data:', e);
      }
    }

    fetchLiveHistory();
    const interval = setInterval(fetchLiveHistory, 6000);
    return () => clearInterval(interval);
  }, []);

  // Format relative date string
  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return 'Just now';
    const now = Date.now();
    const diffSec = Math.floor((now - timestamp) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hr ago`;
    return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Real-time stats calculation
  const totalCount = items.length;
  const targetCount = 10;
  const progressPct = Math.min(100, Math.round((totalCount / targetCount) * 100));

  const recentDisplayItems = items.slice(0, 4).map((item) => ({
    id: item.id,
    title: item.title || 'Untitled Activity',
    meta: `${item.type ? item.type.toUpperCase() : 'SAVED'} • ${item.input ? item.input.slice(0, 40) + '…' : 'Document'}`,
    date: formatRelativeTime(item.createdAt),
  }));

  return (
    <>
      {/* Hero Greeting Section */}
      <div className="dash-hero-container">
        <div className="dash-hero-left">
          <div className="dash-greeting-row">
            <span className="dash-greeting">{greeting},</span>
            <span className="dash-live-badge" title="Live sync active">
              <span className="dash-live-pulse" /> Real-Time Sync {lastSync ? `(${lastSync})` : ''}
            </span>
          </div>
          <h1 className="dash-name-title">
            {firstName} <span className="dash-title-line" />
          </h1>
          <p className="dash-subtitle">
            Turn long text into clear summaries, key insights, organized notes and meaningful answers.
          </p>
        </div>
      </div>

      {/* Quick Action Cards Grid */}
      <div className="dash-cards-grid">
        <Link href="/dashboard/summarize" className="dash-action-card">
          <div>
            <div className="dash-card-icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </div>
            <div className="dash-card-title-text">AI Summarize</div>
            <div className="dash-card-desc-text">
              Get clear, concise summaries from long articles, reports or documents.
            </div>
          </div>
          <div className="dash-card-btn-arrow">&rarr;</div>
        </Link>

        <Link href="/dashboard/insights" className="dash-action-card">
          <div>
            <div className="dash-card-icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <div className="dash-card-title-text">Text Insights</div>
            <div className="dash-card-desc-text">
              Real-time graphical analytics, metrics, and entity breakdowns.
            </div>
          </div>
          <div className="dash-card-btn-arrow">&rarr;</div>
        </Link>

        <Link href="/dashboard/ask" className="dash-action-card">
          <div>
            <div className="dash-card-icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <div className="dash-card-title-text">Ask AI &amp; Notes</div>
            <div className="dash-card-desc-text">
              Ask questions with 📎 paperclip attachments or write smart notes.
            </div>
          </div>
          <div className="dash-card-btn-arrow">&rarr;</div>
        </Link>

        <Link href="/dashboard/history" className="dash-action-card">
          <div>
            <div className="dash-card-icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="dash-card-title-text">Live History</div>
            <div className="dash-card-desc-text">
              View and manage all {totalCount} saved documents and outputs.
            </div>
          </div>
          <div className="dash-card-btn-arrow">&rarr;</div>
        </Link>
      </div>

      {/* Bottom Activity & Live Widgets Grid */}
      <div className="dash-bottom-grid">
        {/* Recent Activity Section (Real-Time) */}
        <div className="dash-panel">
          <div className="dash-panel-header-bar">
            <div className="dash-panel-heading">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              Recent Activity {totalCount > 0 ? `(${totalCount})` : ''}
            </div>
          </div>

          {recentDisplayItems.length > 0 ? (
            <>
              <div className="dash-activity-rows">
                {recentDisplayItems.map((item) => (
                  <Link key={item.id} href="/dashboard/history" className="dash-activity-row-item">
                    <div className="dash-row-left">
                      <div className="dash-row-doc-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      </div>
                      <div className="dash-row-details">
                        <b>{item.title}</b>
                        <span>{item.meta}</span>
                      </div>
                    </div>

                    <div className="dash-row-right">
                      <span>{item.date}</span>
                      <span className="dash-row-arrow">&rsaquo;</span>
                    </div>
                  </Link>
                ))}
              </div>
              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
                <Link href="/dashboard/history" style={{ color: '#00d2b4', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none', display: 'inline-block' }}>
                  View all {totalCount > 4 ? `(${totalCount})` : ''} activities &rarr;
                </Link>
              </div>
            </>
          ) : (
            <div style={{ padding: '36px 20px', textAlign: 'center' }}>
              <p style={{ color: 'var(--soft-slate)', margin: '0 0 16px', fontSize: '0.9rem' }}>
                No recent activity yet. Summarize a document or write a note to get started!
              </p>
              <Link href="/dashboard/summarize" className="sn-new-note-btn" style={{ textDecoration: 'none', display: 'inline-block', fontSize: '0.85rem', padding: '8px 18px' }}>
                + Summarize Document
              </Link>
            </div>
          )}
        </div>

        {/* Right Stack Live Widgets */}
        <div className="dash-right-stack">
          {/* Real-Time Progress Widget */}
          <div className="dash-side-widget">
            <div className="dash-widget-title">
              <span>📈</span> Real-Time Progress
            </div>
            <div className="dash-widget-text" style={{ fontSize: '.84rem' }}>
              {totalCount > 0
                ? `You have processed ${totalCount} document${totalCount === 1 ? '' : 's'} live.`
                : 'Start processing documents in AI Summarize to track live progress!'}
            </div>
            <div className="dash-widget-progress-track">
              <div className="dash-widget-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="dash-widget-footer-info">
              <b>{totalCount} / {targetCount} Documents</b>
              <span>{progressPct}% Completed</span>
            </div>
          </div>

          {/* Quick Tip Widget */}
          <div className="dash-side-widget">
            <div className="dash-widget-title">
              <span>📌</span> Quick Tip
            </div>
            <div className="dash-widget-text">
              Use Ask AI &amp; Notes to attach documents with 📎 and get instant real-time answers.
            </div>
            <div className="dash-quote-widget-footer">
              <span>“Knowledge is only useful when it&apos;s easy to find, understand, and apply.”</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
