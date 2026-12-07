import { textStats, splitSentences } from './textstats.js';
import { notesToMarkdown } from './format.js';

export class AIError extends Error { constructor(m, status = 502) { super(m); this.status = status; } }

const MAX_CHARS = 24000;
const STOP = new Set('the a an and or but of to in on at for with by from as is are was were be been it its this that these those he she they we you i not no so if than then there their our your his her has have had will would can could may might do does did about into over also more most such which who whom what when where how'.split(' '));

/* ---------- Groq (server-side only) ---------- */
async function groq(messages, json) {
  const models = [
    process.env.GROQ_MODEL,
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
  ].filter(Boolean);
  const candidateModels = [...new Set(models)];

  let lastErrMsg = '';
  let hitRateLimit = false;

  for (const model of candidateModels) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.3,
          ...(json ? { response_format: { type: 'json_object' } } : {}),
        }),
      });

      if (r.status === 401) {
        throw new AIError('The AI service rejected the API key. Check GROQ_API_KEY in .env.local.', 502);
      }

      if (r.status === 429) {
        hitRateLimit = true;
        const errObj = await r.json().catch(() => ({}));
        lastErrMsg = errObj.error?.message || 'The AI service is rate limited right now.';
        continue;
      }

      if (r.ok) {
        const d = await r.json();
        return d.choices?.[0]?.message?.content ?? '';
      }

      const errObj = await r.json().catch(() => ({}));
      lastErrMsg = errObj.error?.message || `The AI service returned an error (${r.status}).`;
    } catch (e) {
      if (e instanceof AIError) throw e;
      lastErrMsg = e.message;
    }
  }

  if (hitRateLimit) {
    throw new AIError('The AI service is rate limited right now. Wait a moment and try again.', 429);
  }
  throw new AIError(lastErrMsg || 'The AI service returned an error. Try again shortly.', 502);
}

const parse = (s) => {
  try {
    const cleaned = String(s || '')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(cleaned);
  } catch {
    const match = String(s || '').match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch {}
    }
    throw new AIError('The AI returned a response Noviq could not read. Try again.', 502);
  }
};
const arr = (x) => (Array.isArray(x) ? x.map(String).filter(Boolean) : []);

const SYS = `You are Noviq, a precise, source-grounded text-intelligence engine.
CRITICAL INTEGRITY DIRECTIVES:
- Work STRICTLY and ONLY from the provided text. Never invent facts, assume unstated details, or introduce unsupported claims or statistics.
- Preserve the exact meaning without exaggeration, inflation, or speculation.
- Preserve all important qualifiers present in the text, such as "may," "can," "hypothetical," "associated with," "typically," or "observed pattern."
- Never strengthen correlation into causation. When a statistic or finding describes an observed relationship rather than a guaranteed effect, retain that exact conditional context.
- Respond with valid JSON only.`;

async function viaGroq(feature, { text, option, question, history }) {
  const doc = text.slice(0, MAX_CHARS);
  if (feature === 'summarize') {
    const o = parse(await groq([{ role: 'system', content: SYS }, { role: 'user', content: `Provide a short, high-precision summary of the text in 2-3 clear sentences.

SUMMARIZATION RULES:
- Generate the summary strictly grounded in the provided source text.
- Preserve original meaning without exaggeration, distortion, or introducing unstated facts/statistics.
- Retain all essential qualifiers like "may," "can," "hypothetical," and "associated with."
- Do not convert correlated observations into proven causes.

Return {"summary": string}.\n\nTEXT:\n${doc}` }], true));
    if (!o.summary) throw new AIError('The AI returned an empty summary. Try again.');
    return { summary: String(o.summary), length: 'short' };
  }
  if (feature === 'insights') {
    const o = parse(await groq([{ role: 'system', content: SYS }, { role: 'user', content: `Extract text insights and key points with analytical depth.

STRICT KEY POINTS DIRECTIVES:
1. COMPLEMENTARY INFORMATION: Key points must add distinct, useful findings, statistics, risks, or conclusions that complement the summary, rather than simply repeating or rewording the main summary text.
2. POINT COUNT & BREVITY: Extract exactly 4–5 concise, high-value bullet points.
3. SOURCE GROUNDING & QUALIFIERS: Ground every point strictly in the source text. Keep all original qualifiers such as "may," "can," "hypothetical," and "associated with." Avoid introducing unsupported claims, stats, or exaggerated conclusions.

Return {"keyPoints":[],"keywords":[],"topics":[],"facts":[],"entities":[],"dates":[],"statistics":[],"mainIdeas":[]} (string arrays; empty if none, keyPoints must contain 4–5 distinct bullet strings).\n\nTEXT:\n${doc}` }], true));
    return Object.fromEntries(['keyPoints', 'keywords', 'topics', 'facts', 'entities', 'dates', 'statistics', 'mainIdeas'].map((k) => [k, arr(o[k])]));
  }
  if (feature === 'ask') {
    const msgs = [{ role: 'system', content: 'You are Noviq, an accurate AI text engine. Answer using ONLY the document below. If the answer is not in the document, say so plainly. Be direct, concise, and precise.\n\nDOCUMENT:\n' + doc }];
    (history || []).slice(-8).forEach((m) => msgs.push({ role: m.role === 'user' ? 'user' : 'assistant', content: String(m.content).slice(0, 2000) }));
    msgs.push({ role: 'user', content: question });
    const raw = (await groq(msgs, false)).trim();
    let answer = raw;
    try {
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed.answer) answer = String(parsed.answer);
      else if (typeof parsed === 'object') {
        const vals = Object.values(parsed).flat();
        if (vals.length > 0) answer = vals.map(String).join(', ');
      }
    } catch {}
    if (!answer) throw new AIError('The AI returned an empty answer. Try again.');
    return { answer };
  }
  if (feature === 'notes') {
    const o = parse(await groq([{ role: 'system', content: SYS }, { role: 'user', content: `Turn the text into organized study notes accurately. Return {"heading":string,"sections":[{"subheading":string,"bullets":[string]}],"concepts":[string],"definitions":[{"term":string,"meaning":string}],"important":[string]}.\n\nTEXT:\n${doc}` }], true));
    if (!o.heading && !o.sections) throw new AIError('The AI returned unusable notes. Try again.');
    const n = { heading: String(o.heading || 'Notes'), sections: (o.sections || []).map((s) => ({ subheading: String(s.subheading || ''), bullets: arr(s.bullets) })), concepts: arr(o.concepts), definitions: (o.definitions || []).map((d) => ({ term: String(d.term), meaning: String(d.meaning) })), important: arr(o.important) };
    return { markdown: notesToMarkdown(n) };
  }
  if (feature === 'analyze') {
    const o = parse(await groq([{ role: 'system', content: SYS }, { role: 'user', content: `Assess the writing accurately. Return {"tone": short phrase like "Formal and analytical", "sentiment": {"label":"Positive"|"Neutral"|"Negative"|"Mixed","score": number from -1 to 1}}.\n\nTEXT:\n${doc.slice(0, 8000)}` }], true));
    return { tone: String(o.tone || 'Neutral'), sentiment: { label: String(o.sentiment?.label || 'Neutral'), score: Number(o.sentiment?.score) || 0 } };
  }
  throw new AIError('Unknown feature', 400);
}

/* ---------- Local fallback (used when GROQ_API_KEY is not set) ---------- */
const wordsOf = (t) => (t.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).filter((w) => !STOP.has(w));
function freq(t) { const f = {}; wordsOf(t).forEach((w) => (f[w] = (f[w] || 0) + 1)); return f; }
function rank(text, n) {
  const f = freq(text), ss = splitSentences(text);
  const scored = ss.map((s, i) => ({ s, i, v: wordsOf(s).reduce((a, w) => a + (f[w] || 0), 0) / Math.sqrt(wordsOf(s).length || 1) }));
  return scored.sort((a, b) => b.v - a.v).slice(0, n).sort((a, b) => a.i - b.i).map((x) => x.s);
}
const topWords = (t, n) => Object.entries(freq(t)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w);
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';

function viaLocal(feature, { text, option, question }) {
  const ss = splitSentences(text);
  if (feature === 'summarize') {
    return { summary: rank(text, Math.min(2, ss.length)).join(' '), length: 'short' };
  }
  if (feature === 'insights') {
    const dates = [...new Set(text.match(new RegExp(`\\b(?:${MONTH}\\.?\\s+\\d{1,2}(?:,\\s*\\d{4})?|\\d{1,2}\\s+${MONTH}\\s+\\d{4}|${MONTH}\\s+\\d{4}|\\d{4}-\\d{2}-\\d{2}|(?:19|20)\\d{2})\\b`, 'g')) || [])].slice(0, 8);
    const stats = ss.filter((s) => /\d/.test(s) && /(%|percent|million|billion|thousand|\$|€|£|\d{2,})/i.test(s)).slice(0, 6);
    const ents = {};
    (text.match(/(?<![.!?]\s)(?<!^)\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*\b/g) || []).forEach((e) => { if (!STOP.has(e.toLowerCase())) ents[e] = (ents[e] || 0) + 1; });
    const kw = topWords(text, 10);
    return { keyPoints: rank(text, 3), keywords: kw, topics: kw.slice(0, 5).map(cap), facts: ss.filter((s) => /\d/.test(s)).slice(0, 5), entities: Object.keys(ents).slice(0, 10), dates, statistics: stats, mainIdeas: rank(text, 3) };
  }
  if (feature === 'ask') {
    const q = new Set(wordsOf(question));
    const hits = ss.map((s) => ({ s, v: wordsOf(s).filter((w) => q.has(w)).length })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
    return { answer: hits.length ? hits.map((h) => h.s).join(' ') : 'I could not find anything in the provided text that answers that question.' };
  }
  if (feature === 'notes') {
    const sections = [];
    for (let i = 0; i < ss.length; i += 4) {
      const chunk = ss.slice(i, i + 4);
      sections.push({ subheading: topWords(chunk.join(' '), 2).map(cap).join(' & ') || `Part ${sections.length + 1}`, bullets: chunk });
    }
    const defs = ss.filter((s) => /\b(is|are|refers to|means)\b/.test(s)).slice(0, 4).map((s) => { const m = s.split(/\b(?:is|are|refers to|means)\b/); return { term: m[0].trim().slice(0, 40), meaning: m.slice(1).join(' ').trim() }; }).filter((d) => d.term && d.meaning);
    return { markdown: notesToMarkdown({ heading: ss[0]?.slice(0, 80) || 'Notes', sections: sections.slice(0, 8), concepts: topWords(text, 8).map(cap), definitions: defs, important: ss.filter((s) => /\d/.test(s)).slice(0, 4) }) };
  }
  if (feature === 'analyze') {
    const POS = 'good great excellent improve success benefit positive gain strong best happy growth opportunity effective'.split(' ');
    const NEG = 'bad poor fail risk loss problem negative decline weak worst sad threat difficult issue crisis'.split(' ');
    const w = wordsOf(text);
    const p = w.filter((x) => POS.includes(x)).length, n = w.filter((x) => NEG.includes(x)).length;
    const score = Math.round(((p - n) / Math.max(1, p + n)) * 100) / 100;
    const s = textStats(text);
    const tone = /!/.test(text) ? 'Energetic and expressive' : /\b(I|we|you)\b/i.test(text) && /'/.test(text) ? 'Conversational' : s.avgSentence > 22 ? 'Formal and analytical' : 'Neutral and informative';
    return { tone, sentiment: { label: p && n ? 'Mixed' : score > 0.15 ? 'Positive' : score < -0.15 ? 'Negative' : 'Neutral', score } };
  }
  throw new AIError('Unknown feature', 400);
}

export async function runAI(feature, input) {
  const useGroq = !!process.env.GROQ_API_KEY;
  const out = useGroq ? await viaGroq(feature, input) : viaLocal(feature, input);
  const result = feature === 'analyze' ? { ...textStats(input.text), ...out } : feature === 'ask' ? { question: input.question, ...out } : out;
  return { result, mode: useGroq ? 'groq' : 'local' };
}
