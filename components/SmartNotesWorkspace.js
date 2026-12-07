'use client';
import { useState, useRef, useEffect } from 'react';

const INITIAL_NOTES = [];

export default function SmartNotesWorkspace() {
  const [notes, setNotes] = useState(INITIAL_NOTES);
  const [activeId, setActiveId] = useState(null);
  const [isEditing, setIsEditing] = useState(false); // false = static viewing mode, true = editor mode
  const [noteTitle, setNoteTitle] = useState('');
  const [noteText, setNoteText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState('');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);

  useEffect(() => {
    async function loadSavedNotes() {
      try {
        const res = await fetch('/api/history');
        if (res.ok) {
          const data = await res.json();
          const savedNotes = (data.items || [])
            .filter((item) => item.type === 'note')
            .map((item) => {
              let text = '';
              if (typeof item.output === 'string') text = item.output;
              else if (typeof item.output === 'object' && item.output !== null) {
                text = item.output.markdown || item.output.text || JSON.stringify(item.output);
              }
              return {
                id: item.id,
                title: item.title || 'Saved Note',
                content: text,
                date: item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently',
              };
            });
          if (savedNotes.length > 0) {
            setNotes(savedNotes);
            setActiveId(savedNotes[0].id);
          } else {
            setNotes([]);
            setActiveId(null);
          }
        }
      } catch (e) {
        console.error('Failed to load notes from history:', e);
      }
    }
    loadSavedNotes();
  }, []);


  const fileRef = useRef(null);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  // Sync editor fields when editing an existing note
  const startEditNote = (note) => {
    if (note) {
      setActiveId(note.id);
      setNoteTitle(note.title);
      setNoteText(note.content);
    } else {
      setActiveId(null);
      setNoteTitle('');
      setNoteText('');
    }
    setIsEditing(true);
  };

  const createNewNote = () => {
    setActiveId(null);
    setNoteTitle('');
    setNoteText('');
    setIsEditing(true);
  };

  const saveNote = async () => {
    if (!noteText.trim() && !noteTitle.trim()) {
      flash('Please write a note before saving.');
      return;
    }

    const titleToUse = noteTitle.trim() || 'Untitled Note';
    const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    if (activeId) {
      // Update existing note
      setNotes((prev) =>
        prev.map((n) => (n.id === activeId ? { ...n, title: titleToUse, content: noteText, date: todayStr } : n))
      );
      flash('Note updated successfully');
    } else {
      // Create new note
      const newId = 'n_' + Date.now();
      const newNote = {
        id: newId,
        title: titleToUse,
        content: noteText,
        date: todayStr,
      };
      setNotes((prev) => [newNote, ...prev]);
      setActiveId(newId);
      flash('Saved new note');
    }

    setIsEditing(false);

    // Persist to history API silently
    try {
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'note',
          title: titleToUse,
          input: noteTitle,
          output: { markdown: noteText },
        }),
      });
    } catch {}
  };

  const deleteNote = (id, e) => {
    if (e) e.stopPropagation();
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (activeId === id) {
      const remaining = notes.filter((n) => n.id !== id);
      if (remaining.length > 0) {
        setActiveId(remaining[0].id);
      } else {
        setActiveId(null);
      }
    }
    flash('Note deleted');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10_000_000) {
      flash('File is too large. Max 10MB.');
      e.target.value = '';
      return;
    }
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/parse-file', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to extract text from file.');

      const cleanTextVal = (data.text || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFFFD]/g, '').trim();
      if (!cleanTextVal || cleanTextVal.length < 5) {
        throw new Error(`Could not extract readable text from "${file.name}".`);
      }

      setNoteText((prev) => (prev ? prev + '\n\n' + cleanTextVal : cleanTextVal));
      if (!noteTitle) {
        setNoteTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      flash(`Loaded ${file.name}`);
    } catch (err) {
      const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
      const textExts = new Set(['txt', 'md', 'markdown', 'json', 'csv', 'tsv', 'xml', 'html', 'htm', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt', 'sh', 'yml', 'yaml', 'log', 'env', 'sql', 'rtf', 'ini', 'conf']);
      if (textExts.has(ext) || file.type?.startsWith('text/')) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          const content = String(evt.target.result || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFFFD]/g, '').trim();
          if (content.length >= 5) {
            setNoteText((prev) => (prev ? prev + '\n\n' + content : content));
            if (!noteTitle) {
              setNoteTitle(file.name.replace(/\.[^/.]+$/, ''));
            }
            flash(`Loaded ${file.name}`);
          } else {
            flash(err.message || 'Could not extract readable text from this file.');
          }
        };
        reader.onerror = () => {
          flash(err.message || 'Could not read text from this file.');
        };
        reader.readAsText(file);
      } else {
        flash(err.message || 'Could not extract text from this file. Please select a document containing text.');
      }
    } finally {
      e.target.value = '';
    }
  };

  const applyFormat = (type) => {
    if (type === 'bold') setIsBold(!isBold);
    if (type === 'italic') setIsItalic(!isItalic);
    if (type === 'underline') setIsUnderline(!isUnderline);
    if (type === 'bullet') setNoteText((prev) => prev + '\n• ');
    if (type === 'number') setNoteText((prev) => prev + '\n1. ');
    if (type === 'link') {
      const url = prompt('Enter URL link:');
      if (url) setNoteText((prev) => prev + ` [link](${url})`);
    }
  };

  const filteredNotes = notes.filter((n) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
  });

  const activeNote = notes.find((n) => n.id === activeId) || notes[0];

  return (
    <div className="sn-layout-container">
      <div className="sn-main-area">
        {/* Eyebrow Header */}
        <div className="sn-eyebrow">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <span>SMART NOTES</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h1 className="sn-heading-title" style={{ margin: 0 }}>
              {isEditing ? (activeId ? 'Edit Note' : 'New Note') : 'Saved Notes'}
            </h1>
            <p className="sn-subtitle" style={{ margin: '4px 0 0 0' }}>
              {isEditing ? 'Write, format, or load document text.' : 'Read and organize your saved notes in one clean workspace.'}
            </p>
          </div>

          {isEditing && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setIsEditing(false)}>
              ← Back to Notes
            </button>
          )}
        </div>

        {/* MODE 1: STATIC VIEW (When user is NOT writing a note) */}
        {!isEditing && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {/* Middle Section: Create New Note Option Box */}
            <div className="sn-static-card" style={{ padding: '36px 24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', border: '1px stroke rgba(255,255,255,0.08)' }}>
              <h2 style={{ color: 'var(--rice-white)', fontSize: '1.25rem', fontWeight: 600, margin: '0 0 8px' }}>
                Create a New Note
              </h2>
              <p style={{ color: 'var(--soft-slate)', fontSize: '0.9rem', maxWidth: 460, margin: '0 auto 20px', lineHeight: 1.5 }}>
                Start writing a new note from scratch or upload a document to format ideas into your personal workspace.
              </p>
              <button
                type="button"
                className="sn-new-note-btn"
                onClick={createNewNote}
                style={{ padding: '12px 28px', fontSize: '0.95rem' }}
              >
                + Create New Note
              </button>
            </div>

            {/* Bottom Section: Notes Library */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <b style={{ color: 'var(--rice-white)', fontSize: '1rem', letterSpacing: '-0.01em' }}>
                  Notes Library ({notes.length})
                </b>

                <div className="sn-search-input-box" style={{ width: 220 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search notes…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {filteredNotes.length > 0 ? (
                <div className="sn-notes-grid">
                  {filteredNotes.map((note) => (
                    <div
                      key={note.id}
                      className="sn-grid-card"
                      onClick={() => startEditNote(note)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div>
                        <div className="sn-card-head-row">
                          <span className="sn-card-title">{note.title}</span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={(e) => deleteNote(note.id, e)}
                            style={{ color: '#F87171', padding: '2px 6px', fontSize: '0.75rem' }}
                            title="Delete note"
                          >
                            🗑️
                          </button>
                        </div>
                        <p className="sn-card-excerpt">{note.content}</p>
                      </div>

                      <div className="sn-card-footer-row">
                        <span>{note.date}</span>
                        <button
                          type="button"
                          className="sn-card-more-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditNote(note);
                          }}
                        >
                          Edit →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '32px 20px', textAlign: 'center', background: 'rgba(255,255,255,0.015)', borderRadius: 12, border: '1px dashed rgba(255,255,255,0.08)' }}>
                  <p style={{ color: 'var(--soft-slate)', margin: 0, fontSize: '0.9rem' }}>
                    {searchQuery ? 'No notes match your search query.' : 'No notes in your library yet. Click "+ Create New Note" above to get started.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 2: EDITOR MODE (When user clicks "+ New Note" or "Edit") */}
        {isEditing && (
          <div className="sn-editor-card">
            {/* Note Title Input */}
            <div className="sn-title-input-wrapper">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="sn-title-icon">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
              <input
                type="text"
                className="sn-title-input"
                placeholder="Note Title (optional)"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
              />
            </div>

            {/* Note Textarea Container with Formatting Toolbar */}
            <div className="sn-editor-box">
              <div className="sn-toolbar">
                <button
                  type="button"
                  className={`sn-tool-btn ${isBold ? 'active' : ''}`}
                  onClick={() => applyFormat('bold')}
                  title="Bold"
                >
                  <b>B</b>
                </button>
                <button
                  type="button"
                  className={`sn-tool-btn ${isItalic ? 'active' : ''}`}
                  onClick={() => applyFormat('italic')}
                  title="Italic"
                >
                  <i>I</i>
                </button>
                <button
                  type="button"
                  className={`sn-tool-btn ${isUnderline ? 'active' : ''}`}
                  onClick={() => applyFormat('underline')}
                  title="Underline"
                >
                  <u>U</u>
                </button>
                <button
                  type="button"
                  className="sn-tool-btn"
                  onClick={() => applyFormat('link')}
                  title="Insert Link"
                >
                  🔗
                </button>

                <span className="sn-tool-sep" />

                <button
                  type="button"
                  className="sn-tool-btn"
                  onClick={() => applyFormat('bullet')}
                  title="Bullet List"
                >
                  ≡
                </button>
                <button
                  type="button"
                  className="sn-tool-btn"
                  onClick={() => applyFormat('number')}
                  title="Numbered List"
                >
                  1.
                </button>


              </div>

              <textarea
                className="sn-textarea"
                placeholder="Start writing your note here..."
                value={noteText}
                style={{
                  fontWeight: isBold ? 'bold' : 'normal',
                  fontStyle: isItalic ? 'italic' : 'normal',
                  textDecoration: isUnderline ? 'underline' : 'none',
                }}
                onChange={(e) => setNoteText(e.target.value)}
              />
            </div>

            {/* Action Footer */}
            <div className="sn-editor-footer">
              <input ref={fileRef} type="file" accept="*/*" hidden onChange={handleFileUpload} />
              <button type="button" className="sn-attach-btn" onClick={() => fileRef.current?.click()}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
                <div className="sn-attach-text">
                  <b>Attach File</b>
                  <span>Load text from file</span>
                </div>
              </button>

              <div className="sn-editor-actions" style={{ marginLeft: 'auto' }}>
                <button type="button" className="sn-btn-draft" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
                <button type="button" className="sn-btn-save" onClick={saveNote}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Save Note
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
