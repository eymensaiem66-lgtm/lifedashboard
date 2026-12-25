import test from 'node:test'; import assert from 'node:assert/strict';
import { derive } from '../src/game.js'; import { addDays } from '../src/dates.js'; import { habitStats, overall, weeksOf, strength } from '../src/habits.js';
const T = '2026-12-25', at = (d, h = 12, m = 0) => new Date(`${d}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime();
const h = (o) => ({ id: 'h', k: 'task', type: 'habit', title: 'Read', diff: 'easy', stat: 'mind', created: addDays(T, -20), days: [], at: 1, ...o });
const log = (d, o) => ({ id: `log:h:${d}`, k: 'log', task: 'h', date: d, type: 'done', stat: 'mind', xp: 1, coins: 1, energy: 1, at: at(d), ...o });
const g = (...l) => derive(Object.fromEntries(l.map((i) => [i.id, i])), T);
test('streak, longest, total and rate', () => {
  const H = h(), s = habitStats(g(H, ...[1, 2, 3, 6, 7, 8, 9, 10].map((n) => log(addDays(T, -n)))), H, T);
  assert.deepEqual([s.streak, s.best, s.total, s.rate], [3, 5, 8, 40]); assert.equal(s.days[T].s, 'open'); assert.equal(s.days[addDays(T, -4)].s, 'miss'); assert.equal(s.days[addDays(T, -6)].lv, 2);
});
test('days off do not break a run, and days before the start still count if logged', () => {
  const H = h({ days: [1, 3, 5], created: '2026-12-21' }), s = habitStats(g(H, log('2026-12-21'), log('2026-12-23'), log('2026-12-25')), H, T); assert.deepEqual([s.best, s.streak, s.days['2026-12-22'].s], [3, 3, 'off']);
  const e = habitStats(g(H, log('2026-12-01')), H, T); assert.equal(e.start, '2026-12-01'); assert.equal(e.total, 1);
});
test('usual time goes round midnight and ignores days filled in later', () => {
  const H = h(), a = addDays(T, -2), b = addDays(T, -1), s = habitStats(g(H, log(a, { at: at(a, 23, 50) }), log(b, { at: at(b, 0, 10) }), log(addDays(T, -5), { at: at(T, 15) })), H, T); assert.equal(s.usual, 0); assert.equal(habitStats(g(H), H, T).usual, null);
});
test('goal, milestone, everything together and week columns', () => {
  const H = h({ target: 4 }), s = habitStats(g(H, log(T)), H, T); assert.deepEqual([s.target, s.progress, s.own], [4, .25, true]); assert.equal(habitStats(g(h(), log(T)), h(), T).target, 7);
  const o = overall(g(H, { ...h(), id: 'x' }, log(T)), T)[T]; assert.deepEqual([o.done, o.due, o.lv], [1, 2, 2]);
  const w = weeksOf(T, 20), p = weeksOf(T, 20, 1); assert.equal(w.cols.at(-1), '2026-12-21'); assert.equal(w.last, T); assert.equal(addDays(p.last, 1), w.first); assert.deepEqual([1, 3, 7, 14].map(strength), [1, 2, 3, 4]);
});
