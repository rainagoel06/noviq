import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDB, writeDB } from '@/lib/db';
import { hashPassword, startSession } from '@/lib/auth';

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim(), email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
  if (name.length < 2) return NextResponse.json({ error: 'Enter your name.', field: 'name' }, { status: 400 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address.', field: 'email' }, { status: 400 });
  if (pw.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters.', field: 'password' }, { status: 400 });
  const db = readDB();
  if (db.users.some((u) => u.email === email)) return NextResponse.json({ error: 'An account with this email already exists. Log in instead.', field: 'email' }, { status: 409 });
  const user = { id: crypto.randomUUID(), name, email, passwordHash: hashPassword(pw), createdAt: Date.now(), usage: {} };
  db.users.push(user);
  writeDB(db);
  await startSession(user.id);
  return NextResponse.json({ ok: true });
}
