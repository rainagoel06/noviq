// Pure helpers shared by server and client.
export function notesToMarkdown(n) {
  const l = [`# ${n.heading || 'Notes'}`, ''];
  (n.sections || []).forEach((s) => { l.push(`## ${s.subheading}`); (s.bullets || []).forEach((b) => l.push(`- ${b}`)); l.push(''); });
  if (n.concepts?.length) { l.push('## Key concepts'); n.concepts.forEach((c) => l.push(`- ${c}`)); l.push(''); }
  if (n.definitions?.length) { l.push('## Definitions'); n.definitions.forEach((d) => l.push(`- **${d.term}:** ${d.meaning}`)); l.push(''); }
  if (n.important?.length) { l.push('## Important information'); n.important.forEach((c) => l.push(`- ${c}`)); }
  return l.join('\n').trim();
}
const list = (t, a) => (a?.length ? `${t}\n${a.map((x) => `- ${x}`).join('\n')}\n` : '');
export function resultToText(type, r) {
  if (!r) return '';
  if (type === 'summary') return r.summary;
  if (type === 'note') return r.markdown;
  if (type === 'question') return `Q: ${r.question}\n\n${r.answer}`;
  if (type === 'insight')
    return [list('Key points', r.keyPoints), list('Main ideas', r.mainIdeas), list('Keywords', r.keywords), list('Topics', r.topics),
      list('Facts', r.facts), list('Entities', r.entities), list('Dates', r.dates), list('Statistics', r.statistics)].filter(Boolean).join('\n');
  if (type === 'analysis')
    return `Words: ${r.words}\nCharacters: ${r.characters}\nSentences: ${r.sentences}\nReading time: ${r.readingMinutes} min\nReadability: ${r.readability}/100 (${r.readabilityLabel})\nComplexity: ${r.complexityLabel}\nTone: ${r.tone}\nSentiment: ${r.sentiment?.label} (${r.sentiment?.score})`;
  return '';
}
export const TYPE_LABEL = { summary: 'Summary', insight: 'Insights', question: 'Question', note: 'Notes', analysis: 'Analysis' };
export const makeTitle = (t) => { const s = t.trim().replace(/\s+/g, ' '); return s.length > 56 ? s.slice(0, 56).trim() + '…' : s; };
