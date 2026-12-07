import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getUser } from '@/lib/auth';
import { readDB, writeDB, itemsFor, TYPES } from '@/lib/db';

const deny = () => NextResponse.json({ error: 'Please log in to continue.' }, { status: 401 });

export async function GET() {
  const user = await getUser(); if (!user) return deny();
  return NextResponse.json({ items: itemsFor(user.id) });
}
export async function POST(req) {
  const user = await getUser(); if (!user) return deny();
  const b = await req.json().catch(() => ({}));
  if (!TYPES.includes(b.type) || !b.output) return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 });
  const db = readDB();
  const item = { id: crypto.randomUUID(), userId: user.id, type: b.type, title: String(b.title || 'Untitled').slice(0, 120), input: String(b.input || '').slice(0, 60000), output: b.output, createdAt: Date.now() };
  db.items.push(item);
  writeDB(db);
  return NextResponse.json({ item });
}
export async function DELETE(req) {
  const user = await getUser(); if (!user) return deny();
  const id = new URL(req.url).searchParams.get('id');
  const db = readDB();
  const before = db.items.length;
  db.items = db.items.filter((i) => !(i.id === id && i.userId === user.id)); // only the owner can delete
  if (db.items.length === before) return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
  writeDB(db);
  return NextResponse.json({ ok: true });
}
