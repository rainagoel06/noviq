'use client';
import { useRef, useState } from 'react';
import Results from './Results';
import { resultToText, makeTitle } from '@/lib/format';

const STEPS = ['1. Input', '2. AI Summary', '3. Key Points'];

export default function SummarizeNotesWorkspace() {
  const [text, setText] = useState('');
  const [state, setState] = useState('idle'); // idle | loading | done | error
  const [summaryResult, setSummaryResult] = useState(null);
  const [keyPoints, setKeyPoints] = useState(null);
  const [mode, setMode] = useState('');
  const [error, setError] = useState('');
  const [savedSummary, setSavedSummary] = useState(false);
  const [toast, setToast] = useState('');
  const fileRef = useRef();

  const flash = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 2200);
  };

  async function generateSummary() {
    if (text.trim().length < 20) {
      setError('Add a longer text (at least a sentence or two) to get started.');
      setState('error');
      return;
    }
    setState('loading');
    setError('');
    setSavedSummary(false);

    try {
      const r1 = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, option: 'short' }),
      });
      const d1 = await r1.json();
      if (r1.status === 401) {
        window.location.href = '/auth';
        return;
      }
      if (!r1.ok) throw new Error(d1.error || 'Summarization request failed.');

      setSummaryResult(d1.result);
      setMode(d1.mode);

      const r2 = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (r2.ok) {
        const d2 = await r2.json();
        setKeyPoints(d2.result?.keyPoints || []);
      }

      // Auto-persist summary to history for Text Insights
      try {
        await fetch('/api/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'summary',
            title: makeTitle(text),
            input: text,
            output: d1.result,
          }),
        });
      } catch (err) {}

      setState('done');
    } catch (e) {
      setError(e.message === 'Failed to fetch' ? 'Could not reach server. Check connection.' : e.message);
      setState('error');
    }
  }

  async function saveResult() {
    const r = await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'summary',
        title: makeTitle(text),
        input: text,
        output: summaryResult,
      }),
    });
    if (r.ok) {
      setSavedSummary(true);
      flash('Saved summary to history');
    } else {
      flash('Could not save. Try again.');
    }
  }

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(resultToText('summary', summaryResult));
      flash('Copied summary');
    } catch {
      flash('Copy failed');
    }
  };

  function clearAll() {
    setText('');
    setSummaryResult(null);
    setKeyPoints(null);
    setState('idle');
    setError('');
    setSavedSummary(false);
  }

  async function upload(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10_000_000) {
      setError('File is too large. Keep under 10 MB.');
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
      flash(`Loaded text from ${f.name}`);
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
      <div className="page-head">
        <h1>AI Summarize</h1>
        <p>
          Transform long articles, reports, and documents into clear, short, and precise AI summaries with key points.
        </p>
      </div>

      <div className="pipe" aria-label="Workflow step">
        {STEPS.map((s, i) => (
          <span key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>
            {s}
          </span>
        ))}
      </div>

      <div className="work">
        <div>
          <textarea
            className="input textarea"
            aria-label="Your text"
            placeholder="Paste the article, report, or transcript you want summarized with key points…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="toolbar">
            <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current.click()}>
              Upload File
            </button>
            <input ref={fileRef} type="file" accept="*/*" hidden onChange={upload} />
            <button className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!text && !summaryResult}>
              Clear
            </button>
            <span className="grow" />
            <span className="small muted">{text.trim() ? text.trim().split(/\s+/).length : 0} words</span>
            <button className="btn btn-primary" onClick={generateSummary} disabled={state === 'loading'}>
              {state === 'loading' ? (
                <>
                  <span className="spin" /> Generating…
                </>
              ) : (
                'Generate Summary'
              )}
            </button>
          </div>
        </div>

        {state === 'error' && <div className="alert" role="alert">{error}</div>}

        {state === 'idle' && (
          <div className="empty">
            <b>Ready to summarize</b>
            Paste your text above to extract a short, precise summary and key bullet points.
          </div>
        )}

        {state === 'loading' && (
          <div className="skel" aria-busy="true">
            <i style={{ width: '40%' }} />
            <i />
            <i style={{ width: '88%' }} />
            <i style={{ width: '65%' }} />
          </div>
        )}

        {state === 'done' && summaryResult && (
          <>
            {mode === 'local' && (
              <div className="alert info">
                Showing offline heuristic result. Add GROQ_API_KEY to .env.local for full AI generation.
              </div>
            )}

            <div>
              <div className="toolbar" style={{ marginTop: 0, marginBottom: 12 }}>
                <button className="btn btn-ghost btn-sm" onClick={copyResult}>
                  Copy Summary
                </button>
                <button className="btn btn-primary btn-sm" onClick={saveResult} disabled={savedSummary}>
                  {savedSummary ? 'Saved' : 'Save Summary to History'}
                </button>
              </div>
              <Results type="summary" result={summaryResult} />

              {keyPoints && keyPoints.length > 0 && (
                <div style={{ marginTop: 18 }}>
                  <section className="card">
                    <div className="card-head">Extracted Key Points</div>
                    <div className="card-body">
                      <ul>
                        {keyPoints.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  </section>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
