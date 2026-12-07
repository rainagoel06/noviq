'use client';
import { useEffect, useState } from 'react';
import Results from './Results';
import { TYPE_LABEL, resultToText } from '@/lib/format';

const FILTERS = [['summary', 'Summaries'], ['question', 'Questions'], ['note', 'Notes']];
const preview = (i) => { const t = resultToText(i.type, i.output).replace(/[#*\n]+/g, ' ').trim(); return t.length > 130 ? t.slice(0, 130) + '…' : t; };

export default function HistoryList() {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('summary');
  const [view, setView] = useState(null);
  const [error, setError] = useState('');
  async function load() {
    try { const r = await fetch('/api/history'); if (r.status === 401) { window.location.href = '/auth'; return; } const d = await r.json(); if (!r.ok) throw new Error(d.error); setItems(d.items); }
    catch { setError('Could not load your history. Refresh to try again.'); }
  }
  useEffect(() => { load(); }, []);
  async function del(i) {
    if (!confirm(`Delete "${i.title}"? This cannot be undone.`)) return;
    const r = await fetch(`/api/history?id=${i.id}`, { method: 'DELETE' });
    if (r.ok) { setItems((x) => x.filter((y) => y.id !== i.id)); setView(null); } else setError('Could not delete that item.');
  }
  const shown = (items || []).filter((i) => i.type === filter);
  return (
    <>
      <div className="page-head"><h1>History</h1><p>Everything you saved, organized by feature. Only you can see it.</p></div>
      <div className="filters">{FILTERS.map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}</div>
      {error && <div className="alert" role="alert">{error}</div>}
      {items === null && !error && <div className="skel"><i style={{ width: '50%' }} /><i /><i style={{ width: '70%' }} /></div>}
      {items && !shown.length && <div className="empty"><b>Nothing saved here yet</b>Use Save to history on any result and it will show up here.</div>}
      <div className="work">{shown.map((i) => (
        <article className="card" key={i.id}><div className="card-head"><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.title}</span><span className="badge" style={{ background: 'var(--sage)', color: '#fff' }}>{TYPE_LABEL[i.type]}</span></div>
          <div className="card-body"><p style={{ color: '#4d433f' }}>{preview(i)}</p>
            <div className="toolbar"><span className="small" style={{ color: '#7d7266' }}>{new Date(i.createdAt).toLocaleString()}</span><span className="grow" />
              <button className="btn btn-light btn-sm" onClick={() => setView(i)}>Open</button><button className="btn btn-light btn-sm" onClick={() => del(i)}>Delete</button></div></div></article>))}</div>
      {view && (<div className="modal-bg" onClick={() => setView(null)}><div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-top"><div><h2>{view.title}</h2><span className="small muted">{TYPE_LABEL[view.type]} · {new Date(view.createdAt).toLocaleString()}</span></div><button className="btn btn-ghost btn-sm" onClick={() => setView(null)}>Close</button></div>
        <Results type={view.type} result={view.output} />
        <div className="toolbar"><button className="btn btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(resultToText(view.type, view.output))}>Copy</button><button className="btn btn-danger btn-sm" onClick={() => del(view)}>Delete</button></div>
      </div></div>)}
    </>
  );
}
