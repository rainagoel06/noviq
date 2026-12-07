'use client';
import { useRef, useState } from 'react';
import Results from './Results';
import { resultToText, makeTitle } from '@/lib/format';

const STEPS = ['Input', 'AI processing', 'Result'];

export default function ToolShell({ feature, type, title, intro, placeholder, cta, options, emptyHint }) {
  const [text, setText] = useState('');
  const [opt, setOpt] = useState(options ? 'medium' : null);
  const [state, setState] = useState('idle'); // idle | loading | done | error
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState('');
  const file = useRef();
  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2200); };

  async function run() {
    if (text.trim().length < 20) { setError('Add a longer text (at least a sentence or two) to get started.'); setState('error'); return; }
    setState('loading'); setError(''); setSaved(false);
    try {
      const r = await fetch(`/api/ai/${feature}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, option: opt }) });
      const d = await r.json();
      if (r.status === 401) { window.location.href = '/auth'; return; }
      if (!r.ok) throw new Error(d.error || 'Request failed.');
      setResult(d.result); setMode(d.mode); setState('done');
    } catch (e) { setError(e.message === 'Failed to fetch' ? 'Could not reach the server. Check your connection and try again.' : e.message); setState('error'); }
  }

  async function save() {
    const r = await fetch('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, title: makeTitle(text), input: text, output: result }) });
    if (r.ok) { setSaved(true); flash('Saved to history'); } else flash('Could not save. Try again.');
  }

  const copy = async () => { try { await navigator.clipboard.writeText(resultToText(type, result)); flash('Copied'); } catch { flash('Copy failed'); } };

  function clearAll() { setText(''); setResult(null); setState('idle'); setError(''); setSaved(false); }

  async function upload(e) {
    const f = e.target.files?.[0]; if (!f) return;

    if (f.size > 10_000_000) {
      setError('File is too large. Please select a file under 10 MB.');
      setState('error');
      e.target.value = '';
      return;
    }

    setState('loading');
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', f);
      const res = await fetch('/api/parse-file', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to extract text from file.');
      const cleanTextVal = (data.text || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFFFD]/g, '').trim();
      if (!cleanTextVal || cleanTextVal.length < 5) {
        throw new Error(`Could not extract readable text from "${f.name}". Please ensure the file contains text content.`);
      }
      setText(cleanTextVal);
      setState('idle');
      flash(`Extracted text from ${f.name}`);
    } catch (err) {
      const ext = (f.name || '').split('.').pop()?.toLowerCase() || '';
      const textExts = new Set(['txt', 'md', 'markdown', 'json', 'csv', 'tsv', 'xml', 'html', 'htm', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt', 'sh', 'yml', 'yaml', 'log', 'env', 'sql', 'rtf', 'ini', 'conf']);
      if (textExts.has(ext) || f.type?.startsWith('text/')) {
        const rd = new FileReader();
        rd.onload = () => {
          const textRes = String(rd.result || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFFFD]/g, '').trim();
          if (textRes.length >= 5) {
            setText(textRes);
            setState('idle');
            setError('');
            flash(`Loaded text from ${f.name}`);
          } else {
            setError(err.message || 'Could not extract readable text from this file.');
            setState('error');
          }
        };
        rd.onerror = () => {
          setError(err.message || 'Could not read text from this file.');
          setState('error');
        };
        rd.readAsText(f);
      } else {
        setError(err.message || 'Could not extract text from this file. Please ensure it is a valid document with text.');
        setState('error');
      }
    } finally {
      e.target.value = '';
    }
  }

  const step = state === 'loading' ? 1 : state === 'done' ? 2 : 0;

  return (
    <>
      <div className="page-head"><h1>{title}</h1><p>{intro}</p></div>
      <div className="pipe" aria-label="Progress">{STEPS.map((s, i) => <span key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>{s}</span>)}</div>
      <div className="work">
        <div>
          <textarea className="input textarea" aria-label="Your text" placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="toolbar">
            <button className="btn btn-ghost btn-sm" onClick={() => file.current.click()}>Upload File</button>
            <input ref={file} type="file" accept="*/*" hidden onChange={upload} />
            <button className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!text && !result}>Clear</button>
            <span className="grow" /><span className="small muted">{text.trim() ? text.trim().split(/\s+/).length : 0} words</span>
            <button className="btn btn-primary" onClick={run} disabled={state === 'loading'}>{state === 'loading' ? <><span className="spin" /> Working…</> : cta}</button>
          </div>
        </div>
        {state === 'error' && <div className="alert" role="alert">{error}</div>}
        {state === 'idle' && <div className="empty"><b>Nothing here yet</b>{emptyHint}</div>}
        {state === 'loading' && <div className="skel" aria-busy="true"><i style={{ width: '40%' }} /><i /><i style={{ width: '88%' }} /><i style={{ width: '65%' }} /></div>}
        {state === 'done' && (<>
          {mode === 'local' && <div className="alert info">Showing a basic offline result. Add GROQ_API_KEY to .env.local for full AI output.</div>}
          <div className="toolbar" style={{ marginTop: 0 }}>
            <button className="btn btn-ghost btn-sm" onClick={copy}>Copy</button>
            <button className="btn btn-primary btn-sm" onClick={save} disabled={saved}>{saved ? 'Saved' : 'Save to history'}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => { setResult(null); setState('idle'); }}>{type === 'note' ? 'Clear notes' : 'Clear result'}</button>
          </div>
          <Results type={type} result={result} onChange={type === 'note' ? (r) => { setResult(r); setSaved(false); } : undefined} />
        </>)}
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
