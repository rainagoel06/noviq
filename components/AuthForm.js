'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AuthForm({ initialMode }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function validate() {
    const e = {};
    if (mode === 'signup' && f.name.trim().length < 2) e.name = 'Enter your name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Enter a valid email address.';
    if (mode === 'signup') {
      if (f.password.length < 6) e.password = 'Password must be at least 6 characters.';
    } else {
      if (!f.password) e.password = 'Enter your password.';
    }
    return e;
  }
  async function submit(ev) {
    ev.preventDefault(); setMsg('');
    const e = validate(); setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const d = await r.json();
      if (!r.ok) { if (d.field) setErrs({ [d.field]: d.error }); else setMsg(d.error || 'Something went wrong.'); setBusy(false); return; }
      router.push('/dashboard'); router.refresh();
    } catch { setMsg('Could not reach the server. Check your connection and try again.'); setBusy(false); }
  }
  return (
    <div className="card auth-card light">
      <div className="tabs" role="tablist">
        {['login', 'signup'].map((m) => (<button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'on' : ''} onClick={() => { setMode(m); setErrs({}); setMsg(''); }}>{m === 'login' ? 'Log in' : 'Create account'}</button>))}
      </div>
      <form onSubmit={submit} noValidate>
        {mode === 'signup' && (<div className="field"><label htmlFor="name">Name</label><input id="name" className="input" autoComplete="name" value={f.name} onChange={set('name')} />{errs.name && <div className="err">{errs.name}</div>}</div>)}
        <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" className="input" autoComplete="email" value={f.email} onChange={set('email')} />{errs.email && <div className="err">{errs.email}</div>}</div>
        <div className="field">
          <label htmlFor="pw">Password</label>
          <div className="pw-wrapper">
            <input id="pw" type={showPassword ? 'text' : 'password'} className="input" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} />
            <button
              type="button"
              className="pw-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
          {errs.password && <div className="err">{errs.password}</div>}
        </div>
        {msg && <div className="err" role="alert" style={{ marginBottom: 12 }}>{msg}</div>}
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>{busy ? <><span className="spin" /> {mode === 'login' ? 'Logging in…' : 'Creating account…'}</> : mode === 'login' ? 'Log in' : 'Create account'}</button>
      </form>
    </div>
  );
}
