'use client';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { makeTitle } from '@/lib/format';
import SmartNotesWorkspace from './SmartNotesWorkspace';

export default function AskWorkspace() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState(initialTabParam === 'notes' ? 'notes' : 'ask'); // 'ask' | 'notes'
  const [doc, setDoc] = useState('');
  const [attachedFile, setAttachedFile] = useState(null); // { name, words }
  const [q, setQ] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [local, setLocal] = useState(false);

  const endRef = useRef(null);
  const fileInputRef = useRef(null);
  const promptInputRef = useRef(null);

  const totalWords = doc.trim() ? doc.trim().split(/\s+/).length : 0;

  useEffect(() => {
    if (activeTab === 'ask') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [msgs, busy, activeTab]);

  const flash = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 2200);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10_000_000) {
      setError('File is too large. Keep under 10 MB.');
      e.target.value = '';
      return;
    }

    setBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/parse-file', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to extract text from file.');
      const cleanTextVal = (data.text || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFFFD]/g, '').trim();
      if (!cleanTextVal || cleanTextVal.length < 5) {
        throw new Error(`Could not extract readable text from "${file.name}". Please ensure the file contains text content.`);
      }
      setDoc(cleanTextVal);
      const wCount = cleanTextVal.split(/\s+/).length;
      setAttachedFile({ name: file.name, words: wCount });
      flash(`Attached ${file.name} (${wCount} words)`);
    } catch (err) {
      const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
      const textExts = new Set(['txt', 'md', 'markdown', 'json', 'csv', 'tsv', 'xml', 'html', 'htm', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt', 'sh', 'yml', 'yaml', 'log', 'env', 'sql', 'rtf', 'ini', 'conf']);
      if (textExts.has(ext) || file.type?.startsWith('text/')) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          const content = String(evt.target.result || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFFFD]/g, '').trim();
          if (content.length >= 5) {
            setDoc(content);
            const wCount = content.split(/\s+/).length;
            setAttachedFile({ name: file.name, words: wCount });
            setError('');
            flash(`Attached ${file.name} (${wCount} words)`);
          } else {
            setError(err.message || 'Could not extract readable text from this file.');
          }
        };
        reader.onerror = () => {
          setError(err.message || 'Could not read text from this file.');
        };
        reader.readAsText(file);
      } else {
        setError(err.message || 'Could not extract text from this file. Please ensure it is a valid document containing text.');
      }
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const removeAttachment = () => {
    setDoc('');
    setAttachedFile(null);
    flash('Attachment removed');
  };

  async function submitQuestion(questionText) {
    const question = (questionText || q).trim();
    if (!question) return;

    // Use attached document or allow general prompt if empty
    const contextToUse = doc.trim() || question;

    setError('');
    setBusy(true);
    const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: 'user', content: question }]);
    setQ('');

    try {
      const r = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: contextToUse, question, history }),
      });
      const d = await r.json();
      if (r.status === 401) {
        window.location.href = '/auth';
        return;
      }
      if (!r.ok) throw new Error(d.error || 'Request failed.');
      setLocal(d.mode === 'local');
      setMsgs((m) => [...m, { role: 'assistant', content: d.result.answer, question }]);
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Could not reach server. Check connection.' : err.message);
      setMsgs((m) => m.slice(0, -1));
      setQ(question);
    }
    setBusy(false);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuestion();
    }
  }

  async function saveHistory(m, i) {
    const r = await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'question',
        title: makeTitle(m.question || m.content),
        input: doc || m.question,
        output: { question: m.question, answer: m.content },
      }),
    });
    if (r.ok) {
      setMsgs((x) => x.map((y, j) => (j === i ? { ...y, saved: true } : y)));
      flash('Saved to history');
    } else flash('Could not save. Try again.');
  }

  const sendToSmartNotes = (m) => {
    setActiveTab('notes');
    flash('Opened in Smart Notes!');
  };

  const clearChat = () => {
    setMsgs([]);
    setError('');
    setQ('');
  };

  const suggestions = [
    { label: 'Summary', prompt: 'What is the main summary and key point of this document?' },
    { label: 'Key Risks', prompt: 'What are the main risks, challenges, or vulnerabilities mentioned?' },
    { label: 'Authors & People', prompt: 'Who are the key figures, authors, or entities mentioned?' },
    { label: 'Data & Statistics', prompt: 'What are the key statistics, percentages, or data points?' },
  ];

  return (
    <>
      <div className="page-head" style={{ marginBottom: 16 }}>
        <h1>Ask AI &amp; Smart Notes</h1>
        <p>Chat with your documents using AI or write and organize smart notes in one unified workspace.</p>
      </div>

      {/* Main Mode Tabs */}
      <div className="workspace-tabs" role="tablist">
        <button
          type="button"
          className={`workspace-tab ${activeTab === 'ask' ? 'on' : ''}`}
          onClick={() => setActiveTab('ask')}
        >
          💬 Ask AI Chatbot
        </button>
        <button
          type="button"
          className={`workspace-tab ${activeTab === 'notes' ? 'on' : ''}`}
          onClick={() => setActiveTab('notes')}
        >
          📝 Smart Notes
        </button>
      </div>

      {/* TAB 1: ASK AI CHATBOT WITH CHATGPT-LIKE FILE ATTACHMENT */}
      {activeTab === 'ask' && (
        <div className="chatbot-wrapper">
          {/* Header */}
          <div className="chatbot-header">
            <div className="chatbot-bot-info">
              <div className="chatbot-bot-avatar">N</div>
              <div className="chatbot-bot-details">
                <h3>
                  Noviq AI Engine <span className="chatbot-status-dot" />
                </h3>
                <span>ChatGPT-style Document Intelligence</span>
              </div>
            </div>

            <div className="chatbot-header-actions">
              {attachedFile && (
                <div className="chatgpt-file-badge">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <span>{attachedFile.name}</span>
                  <button type="button" onClick={removeAttachment} title="Remove file">
                    ✕
                  </button>
                </div>
              )}

              {msgs.length > 0 && (
                <button className="btn btn-ghost btn-sm" onClick={clearChat}>
                  Clear Chat
                </button>
              )}
            </div>
          </div>

          {/* Offline Mode Alert */}
          {local && (
            <div className="alert info" style={{ margin: 0, borderRadius: 0, padding: '8px 20px', fontSize: '.84rem' }}>
              Running in basic offline mode. Add GROQ_API_KEY to .env.local for full AI performance.
            </div>
          )}

          {/* Chat Stream */}
          <div className="chatbot-messages">
            {msgs.length === 0 && !busy ? (
              <div className="chatbot-empty-hero">
                <div className="chatbot-empty-icon">N</div>
                <h2>What would you like to ask?</h2>
                <p>
                  {attachedFile
                    ? `Attached "${attachedFile.name}" (${attachedFile.words.toLocaleString()} words). Ask anything below!`
                    : 'Attach a file using the 📎 paperclip icon below or type any question to start.'}
                </p>

                {attachedFile && (
                  <div className="chatbot-suggestions-grid" style={{ marginTop: 16 }}>
                    {suggestions.map((s, idx) => (
                      <button key={idx} className="chatbot-suggestion-chip" onClick={() => submitQuestion(s.prompt)}>
                        <span style={{ color: 'var(--primary-teal)' }}>💬</span> {s.prompt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              msgs.map((m, i) => (
                <div key={i} className={`chatbot-msg-row ${m.role === 'user' ? 'u' : 'a'}`}>
                  {m.role === 'user' ? (
                    <div className="chatbot-user-avatar">U</div>
                  ) : (
                    <div className="chatbot-bot-avatar" style={{ width: 34, height: 34, fontSize: '.9rem' }}>
                      N
                    </div>
                  )}

                  <div className="chatbot-bubble">
                    {m.role === 'assistant' && (
                      <div className="chatbot-bubble-meta">
                        <span>Noviq AI</span>
                      </div>
                    )}
                    <div className="read" style={{ fontSize: m.role === 'user' ? '.95rem' : '1rem' }}>
                      {m.content}
                    </div>

                    {m.role === 'assistant' && (
                      <div className="chatbot-bubble-actions">
                        <button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(m.content).then(() => flash('Copied answer!'))}
                        >
                          Copy
                        </button>
                        <button type="button" disabled={m.saved} onClick={() => saveHistory(m, i)}>
                          {m.saved ? 'Saved' : 'Save to History'}
                        </button>
                        <button type="button" onClick={() => sendToSmartNotes(m)}>
                          📝 Open in Smart Notes
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {busy && (
              <div className="chatbot-msg-row a">
                <div className="chatbot-bot-avatar" style={{ width: 34, height: 34, fontSize: '.9rem' }}>
                  N
                </div>
                <div className="chatbot-thinking-bubble">
                  <div className="chatbot-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span>Noviq AI is reading document &amp; writing answer…</span>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Error Alert */}
          {error && (
            <div className="alert" role="alert" style={{ margin: '0 18px 8px', borderRadius: 8 }}>
              {error}
            </div>
          )}

          {/* CHATGPT-STYLE INPUT DOCK WITH PAPERCLIP FILE ATTACHMENT */}
          <div className="chatbot-input-dock">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion();
              }}
              className="chatbot-input-box"
            >
              {/* Paperclip Upload Button (Just like ChatGPT) */}
              <button
                type="button"
                className="chatgpt-attach-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Attach any file (Documents, Code, Data, PDF, Text, etc.)"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="*/*"
                hidden
                onChange={handleFileUpload}
              />

              <textarea
                ref={promptInputRef}
                rows={1}
                className="chatbot-input-field"
                placeholder={
                  attachedFile
                    ? `Ask a question about ${attachedFile.name}…`
                    : 'Ask anything or attach a document using 📎…'
                }
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={handleKeyDown}
              />

              <button
                type="submit"
                className="chatbot-send-btn"
                disabled={busy || !q.trim()}
                title="Send message"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: SMART NOTES WORKSPACE */}
      {activeTab === 'notes' && <SmartNotesWorkspace />}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
