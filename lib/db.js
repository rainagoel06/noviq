import fs from 'fs';
import path from 'path';
// Local JSON file store (no external database). Every item carries the owner's userId.
const dir = path.join(process.cwd(), '.data');
const file = path.join(dir, 'db.json');
export function readDB() {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { users: [], items: [] }; }
}
export function writeDB(db) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(db));
  fs.renameSync(file + '.tmp', file);
}
export const TYPES = ['summary', 'insight', 'question', 'note', 'analysis'];
export function itemsFor(userId) {
  return readDB().items.filter((i) => i.userId === userId).sort((a, b) => b.createdAt - a.createdAt);
}
export function bumpUsage(userId, feature) {
  const db = readDB();
  const u = db.users.find((x) => x.id === userId);
  if (!u) return;
  u.usage = u.usage || {};
  u.usage[feature] = (u.usage[feature] || 0) + 1;
  writeDB(db);
}
