import { NextResponse } from 'next/server';
import { getUser, endSession } from '@/lib/auth';
import { readDB, writeDB } from '@/lib/db';

export async function PATCH(req) {
  const user = await getUser(); if (!user) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  const { name } = await req.json().catch(() => ({}));
  if (!name || String(name).trim().length < 2) return NextResponse.json({ error: 'Enter your name.' }, { status: 400 });
  const db = readDB();
  db.users.find((u) => u.id === user.id).name = String(name).trim();
  writeDB(db);
  return NextResponse.json({ ok: true });
}
export async function DELETE(req) {
  const user = await getUser(); if (!user) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  const scope = new URL(req.url).searchParams.get('scope');
  const db = readDB();
  db.items = db.items.filter((i) => i.userId !== user.id);
  if (scope === 'account') { db.users = db.users.filter((u) => u.id !== user.id); await endSession(); }
  else if (scope === 'history') { const u = db.users.find((x) => x.id === user.id); u.usage = {}; }
  else return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  writeDB(db);
  return NextResponse.json({ ok: true });
}
