'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './Logo';

const NAV = [
  ['/dashboard', 'Dashboard', '⌂'],
  ['/dashboard/summarize', 'AI Summarize', '✦'],
  ['/dashboard/insights', 'Text Insights', '◇'],
  ['/dashboard/ask', 'Ask AI & Notes', '💬'],
  ['/dashboard/history', 'History', '⟲'],
];

export default function Sidebar({ user }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [out, setOut] = useState(false);

  async function logout() {
    setOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  const userInitial = user?.name ? user.name.trim()[0].toUpperCase() : 'N';

  return (
    <>
      <div className="topbar">
        <Logo size={22} />
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)} aria-label="Open menu">
          Menu
        </button>
      </div>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div>
          <Link href="/dashboard" onClick={() => setOpen(false)}>
            <Logo />
          </Link>
          <nav className="side-nav" aria-label="Dashboard">
            {NAV.map(([href, label, g]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={path === href || (href !== '/dashboard' && path.startsWith(href)) ? 'on' : ''}
              >
                <span className="gl">{g}</span>
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="side-user">
          <div className="side-settings-concat">
            <Link
              href="/dashboard/settings"
              onClick={() => setOpen(false)}
              className={`side-settings-link${path === '/dashboard/settings' ? ' on' : ''}`}
            >
              <span style={{ fontSize: '1rem', color: 'var(--primary-teal)' }}>⚙</span> Settings
            </Link>
            <button className="side-logout-inline" onClick={logout} disabled={out} title="Log out">
              <span className="side-avatar">{userInitial}</span>
              <span>{out ? 'Logging out…' : 'Log out'}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
