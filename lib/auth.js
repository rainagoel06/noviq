import crypto from 'crypto';
import { cookies } from 'next/headers';
import { readDB } from './db';

const SECRET = process.env.AUTH_SECRET || 'dev-only-secret';
const NAME = 'noviq_session';
const MAX_AGE = 60 * 60 * 24 * 7;

export const hashPassword = (pw) => {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
};
export const verifyPassword = (pw, stored) => {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(pw, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const sign = (v) => crypto.createHmac('sha256', SECRET).update(v).digest('hex');

export async function startSession(userId) {
  const payload = `${userId}.${Date.now() + MAX_AGE * 1000}`;
  (await cookies()).set(NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: MAX_AGE,
  });
}
export async function endSession() { (await cookies()).delete(NAME); }

// Returns the authenticated user (without secrets) or null.
export async function getUser() {
  const token = (await cookies()).get(NAME)?.value;
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  const expected = sign(`${uid}.${exp}`);
  const bufSig = Buffer.from(sig);
  const bufExp = Buffer.from(expected);
  if (bufSig.length !== bufExp.length || !crypto.timingSafeEqual(bufSig, bufExp)) return null;
  if (Number(exp) < Date.now()) return null;
  const u = readDB().users.find((x) => x.id === uid);
  return u ? { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt, usage: u.usage || {} } : null;
}
