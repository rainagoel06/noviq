import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { runAI, AIError } from '@/lib/ai';
import { bumpUsage } from '@/lib/db';

const FEATURES = ['summarize', 'insights', 'ask', 'notes', 'analyze'];

export async function POST(req, { params }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please log in to continue.' }, { status: 401 });
  const { feature } = await params;
  if (!FEATURES.includes(feature)) return NextResponse.json({ error: 'Unknown feature.' }, { status: 404 });
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const text = String(body.text || '').trim();
  const question = String(body.question || '').trim();
  if (text.length < 20) return NextResponse.json({ error: 'Add a longer text (at least a sentence or two) to get started.' }, { status: 400 });
  if (text.length > 60000) return NextResponse.json({ error: 'That text is too long. Keep it under 60,000 characters.' }, { status: 400 });
  if (feature === 'ask' && question.length < 2) return NextResponse.json({ error: 'Type a question about your text.' }, { status: 400 });
  try {
    const { result, mode } = await runAI(feature, { text, option: body.option, question, history: body.history });
    bumpUsage(user.id, feature);
    return NextResponse.json({ result, mode });
  } catch (e) {
    const status = e instanceof AIError ? e.status : 502;
    const msg = e instanceof AIError ? e.message : 'Could not reach the AI service. Check your connection and try again.';
    return NextResponse.json({ error: msg }, { status });
  }
}
