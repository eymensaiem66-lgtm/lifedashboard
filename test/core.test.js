import test from 'node:test';
import assert from 'node:assert/strict';
import { derive, outcome, levelFrom } from '../src/game.js';
import { addDays } from '../src/dates.js';
import { Store } from '../src/store.js';
import { startSync } from '../src/sync.js';

const box = {}; globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: (k) => { delete box[k]; } };
const T = '2026-03-30'; // just after a clock change in Europe
const map = (...a) => Object.fromEntries(a.map((i) => [i.id, i]));
const habit = (o) => ({ id: 'h', k: 'task', type: 'habit', title: 'H', diff: 'easy', stat: 'body', created: addDays(T, -10), at: 1, ...o });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('dates cross clock changes and months', () => { assert.equal(addDays('2026-03-28', 1), '2026-03-29'); assert.equal(addDays('2026-03-29', 1), '2026-03-30'); assert.equal(addDays('2026-01-01', -1), '2025-12-31'); });
test('levels', () => { assert.deepEqual(levelFrom(0), { level: 1, into: 0, need: 100 }); assert.deepEqual(levelFrom(250), { level: 3, into: 0, need: 200 }); });
test('finishing gives xp, coins, energy cost; tired halves xp', () => {
  let items = map(...Array.from({ length: 4 }, (_, i) => ({ id: 't' + i, k: 'task', type: 'once', title: 't', diff: 'hard', stat: 'mind', date: T, at: i, created: T })));
  for (let i = 0; i < 4; i++) { const g = derive(items, T), l = outcome(g, items['t' + i], T, 'done', i); items = { ...items, [l.id]: l }; }
  const g = derive(items, T);
  assert.equal(g.xp, 50 + 50 + 25 + 25); assert.equal(g.energy, 0); assert.equal(g.coins, 100); assert.equal(g.stats.mind, 150);
});
test('habit streak counts scheduled days, today is optional', () => {
  const h = habit(); const logs = [1, 2, 3].map((n) => ({ ...outcome(derive(map(h), T), h, addDays(T, -n), 'done', n) }));
  assert.equal(derive(map(h, ...logs), T).streaks.h, 3);
  assert.equal(derive(map(h, logs[0], logs[2]), T).streaks.h, 1);
});
test('days away do not hurt; missed habits on active days do; gentle mode never does', () => {
  const h = habit(); const v = { id: 'vital:x', k: 'vital', date: addDays(T, -1), sleep: 8 };
  assert.equal(derive(map(h), T).hp, 100);
  assert.equal(derive(map(h, v), T).hp, 100); // 97 then +4, capped
  const f = { id: 'log:z', k: 'log', type: 'fail', hurt: 14, date: T, at: 1 };
  assert.equal(derive(map(f), T).hp, 86);
  assert.equal(derive(map(f, { id: 'profile', k: 'profile', gentle: true }), T).hp, 100);
});
test('boss takes xp as damage and pays out once', () => {
  const b = { id: 'b', k: 'boss', hp: 50, coins: 60, at: 1 }, t = { id: 't', k: 'task', type: 'once', diff: 'hard', stat: 'body', date: T, at: 1 };
  const g = derive(map(b, t), T), l = outcome(g, t, T, 'done', 5), g2 = derive(map(b, t, l), T);
  assert.equal(l.boss, 'b'); assert.equal(g2.bosses[0].beaten, true); assert.equal(g2.coins, 85); assert.equal(g2.boss, null);
});
test('overdue one-off tasks stay on today until handled', () => {
  const t = { id: 't', k: 'task', type: 'once', date: addDays(T, -3), at: 1 };
  assert.equal(derive(map(t), T).agenda(T).length, 1); assert.equal(derive(map(t), T).agenda(addDays(T, 1)).length, 0);
});

// A pretend cloud shared by several devices
function cloud() {
  const docs = {}; let clock = 1000; const subs = new Set();
  return { docs, down: false, backend() { const self = this; return {
    listen(cursor, cb) { const send = (l) => cb(l.map((d) => d.i), Math.max(cursor, ...l.map((d) => d.s)), true); const s = (l) => send(l); subs.add(s); setTimeout(() => send(Object.values(docs).filter((d) => d.s > cursor))); return () => subs.delete(s); },
    async write(items) { if (self.down) throw new Error('down'); const l = items.map((i) => (docs[i.id] = { i: structuredClone(i), s: ++clock })); subs.forEach((s) => s(l)); },
  }; } };
}
const go = (s, c) => startSync(s, c.backend(), () => {}, { delay: 1, retry: 20 });
test('two devices converge, offline edits merge, deletes travel', async () => {
  const c = cloud(), a = new Store('A'), b = new Store('B');
  let sa = go(a, c), sb = go(b, c);
  a.put({ id: 'x', k: 'task', title: 'one' }); await wait(20); assert.equal(b.items.x.title, 'one');
  sb(); // B goes offline
  b.put({ id: 'y', k: 'task', title: 'from B' }); await wait(3); a.patch('x', { title: 'two' }); await wait(20);
  sb = go(b, c); await wait(30);
  assert.equal(b.items.x.title, 'two'); assert.equal(a.items.y.title, 'from B');
  b.del('x'); await wait(20); assert.equal(a.items.x.d, 1);
  assert.equal(a.dirty.size + b.dirty.size, 0); sa(); sb();
});
test('an old offline edit cannot overwrite a newer one', async () => {
  const c = cloud(), a = new Store('A2'), b = new Store('B2');
  let sa = go(a, c), sb = go(b, c); a.put({ id: 'x', k: 'task', title: 'one' }); await wait(20); sb();
  b.patch('x', { title: 'old' }); await wait(5); a.patch('x', { title: 'new' }); await wait(20);
  sb = go(b, c); await wait(30); assert.equal(b.items.x.title, 'new'); assert.equal(c.docs.x.i.title, 'new'); sa(); sb();
});
test('failed saves are kept and retried', async () => {
  const c = cloud(), a = new Store('A3'); const s = go(a, c); await wait(5); c.down = true;
  a.put({ id: 'x', k: 'task' }); await wait(15); assert.equal(a.dirty.size, 1); c.down = false; await wait(50); assert.equal(a.dirty.size, 0); assert.ok(c.docs.x); s();
});
test('first sign-in brings guest data without overwriting the account', async () => {
  const c = cloud(); const pc = new Store('U'); let s = go(pc, c); pc.put({ id: 'profile', k: 'profile', name: 'Account' }); await wait(20); s();
  const g = new Store('guest'); g.put({ id: 'profile', k: 'profile', name: 'Guest' }, { id: 'n', k: 'task', title: 'mine' });
  delete box['lifedeck.data.U']; const ph = new Store('U'); s = go(ph, c); await wait(30);
  assert.equal(ph.items.profile.name, 'Account'); assert.equal(ph.items.n.title, 'mine'); assert.ok(c.docs.n); assert.equal(box['lifedeck.data.guest'], undefined); s();
});
test('backup round-trip and bad files', () => {
  const a = new Store('E'); a.put({ id: 'q', k: 'goal', title: 'g' }); const b = new Store('F'); assert.equal(b.import(a.export()), 1); assert.equal(b.items.q.title, 'g');
  assert.throws(() => b.import('{"x":1}'));
});
