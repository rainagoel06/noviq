'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SettingsForm({ user }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function call(url, opts, ok) {
    setBusy(true);
    setMsg('');
    const r = await fetch(url, opts);
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(d.error || 'Something went wrong.');
    ok();
  }

  async function logout() {
    setBusy(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  const saveName = (e) => {
    e.preventDefault();
    call('/api/account', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) }, () => {
      setMsg('Name updated.');
      router.refresh();
    });
  };

  const clearHist = () =>
    confirm('Delete all saved items and reset usage counts?') &&
    call('/api/account?scope=history', { method: 'DELETE' }, () => {
      setMsg('History cleared.');
      router.refresh();
    });

  const delAcct = () =>
    confirm('Delete your account and all of its data? This cannot be undone.') &&
    call('/api/account?scope=account', { method: 'DELETE' }, () => {
      window.location.href = '/';
    });

  return (
    <div className="work" style={{ maxWidth: 560 }}>
      {msg && <div className="alert info" role="status">{msg}</div>}

      <section className="card light">
        <div className="card-head">Profile</div>
        <div className="card-body">
          <form onSubmit={saveName}>
            <div className="field">
              <label htmlFor="n">Name</label>
              <input id="n" className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label>Email</label>
              <input className="input" value={user.email} disabled />
            </div>
            <button className="btn btn-primary btn-sm" disabled={busy || name.trim() === user.name}>
              Save changes
            </button>
          </form>
        </div>
      </section>

      <section className="card light">
        <div className="card-head">Account Session</div>
        <div className="card-body">
          <p style={{ marginBottom: 12 }}>Logged in as {user.email}.</p>
          <button className="btn btn-ghost btn-sm" onClick={logout} disabled={busy}>
            Log out of Noviq
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-head">Your data</div>
        <div className="card-body">
          <p style={{ marginBottom: 12 }}>Saved items are stored on the server under your account only.</p>
          <div className="toolbar" style={{ marginTop: 0 }}>
            <button className="btn btn-light btn-sm" onClick={clearHist} disabled={busy}>
              Clear history
            </button>
            <button
              className="btn btn-danger btn-sm"
              style={{ color: '#a43d25', borderColor: '#d3a79a' }}
              onClick={delAcct}
              disabled={busy}
            >
              Delete account
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
