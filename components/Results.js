'use client';
const Card = ({ title, children, wide }) => (<section className={`card${wide ? ' wide' : ''}`}><div className="card-head">{title}</div><div className="card-body">{children}</div></section>);
const List = ({ items }) => (items?.length ? <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="none">Nothing found in this text.</p>);
const Tags = ({ items, amber }) => (items?.length ? <div>{items.map((x, i) => <span key={i} className={`tag${amber ? ' amber' : ''}`}>{x}</span>)}</div> : <p className="none">Nothing found in this text.</p>);
const Meter = ({ label, value, text, cls }) => (<div className="meter"><div className="top"><span>{label}</span><b>{text}</b></div><div className={`bar ${cls || ''}`}><i style={{ width: `${Math.max(3, Math.min(100, value))}%` }} /></div></div>);

export default function Results({ type, result: r, onChange }) {
  if (!r) return null;
  if (type === 'summary') return (<section className="card"><div className="card-head">Summary <span className="badge">{r.length}</span></div><div className="card-body read">{r.summary}</div></section>);
  if (type === 'question') return (<section className="card"><div className="card-head">{r.question}</div><div className="card-body read">{r.answer}</div></section>);
  if (type === 'note') return (<section className="card"><div className="card-head">Notes <span className="badge">{onChange ? 'Editable' : 'Saved'}</span></div>
    <textarea className="notes-edit" aria-label="Notes" value={r.markdown} readOnly={!onChange} onChange={(e) => onChange?.({ markdown: e.target.value })} /></section>);
  if (type === 'insight') return (
    <div className="insight-grid">
      <Card title="Key points" wide><List items={r.keyPoints} /></Card>
      <Card title="Main ideas"><List items={r.mainIdeas} /></Card>
      <Card title="Important facts"><List items={r.facts} /></Card>
      <Card title="Keywords"><Tags items={r.keywords} amber /></Card>
      <Card title="Topics"><Tags items={r.topics} /></Card>
      <Card title="Names and entities"><Tags items={r.entities} amber /></Card>
      <Card title="Dates"><Tags items={r.dates} /></Card>
      <Card title="Statistics" wide><List items={r.statistics} /></Card>
    </div>);
  if (type === 'analysis') {
    const s = r.sentiment?.score ?? 0;
    return (
      <div className="work">
        <Card title="Basic statistics"><div className="tiles">
          {[[r.words, 'Words'], [r.characters, 'Characters'], [r.sentences, 'Sentences'], [`${r.readingMinutes} min`, 'Reading time']].map(([v, l]) => (<div className="tile" key={l}><b>{v}</b><span>{l}</span></div>))}
        </div></Card>
        <Card title="Writing analysis">
          <Meter label="Readability" value={r.readability} text={`${r.readabilityLabel} (${r.readability}/100)`} />
          <Meter label="Complexity" value={r.complexity} text={r.complexityLabel} cls="amber" />
          <Meter label="Sentiment" value={(s + 1) * 50} text={`${r.sentiment?.label}`} cls="sage" />
          <div style={{ marginTop: 14 }}><span className="small" style={{ color: '#7d7266' }}>Tone </span><span className="tag" style={{ marginLeft: 6 }}>{r.tone}</span></div>
        </Card>
      </div>);
  }
  return null;
}
