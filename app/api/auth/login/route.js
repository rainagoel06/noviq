import { NextResponse } from 'next/server';
import { readDB } from '@/lib/db';
import { verifyPassword, startSession } from '@/lib/auth';

const fails = new Map(); // email -> {n, until}
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
  if (!email || !pw) return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });
  const f = fails.get(email);
  if (f && f.n >= 5 && f.until > Date.now()) return NextResponse.json({ error: 'Too many attempts. Try again in a few minutes.' }, { status: 429 });
  const u = readDB().users.find((x) => x.email === email);
  if (!u || !verifyPassword(pw, u.passwordHash)) {
    fails.set(email, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 10 * 60 * 1000 });
    return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
  }
  fails.delete(email);
  await startSession(u.id);
  return NextResponse.json({ ok: true });
}
