import test from 'node:test'; import assert from 'node:assert/strict';
import { derive, outcome } from '../src/game.js'; import { addDays, parseKey } from '../src/dates.js'; import { parseLine } from '../src/capture.js'; import { remindersBetween } from '../src/reminders.js';
import { projectStats, findTag, milestoneOutcome } from '../src/projects.js';
const T = '2026-12-28', ms = (d) => parseKey(d).getTime() + 432e5, items = (...l) => Object.fromEntries(l.map((i) => [i.id, i])), G = (...l) => derive(items(...l), T);
const p = (o) => ({ id: 'p', k: 'project', name: 'UniBlueprint', status: 'building', at: ms(addDays(T, -30)), u: ms(addDays(T, -30)), ...o }), t = (id, o) => ({ id, k: 'task', type: 'once', title: id, diff: 'medium', stat: 'craft', date: '', created: T, project: 'p', at: ms(addDays(T, -20)), u: ms(addDays(T, -20)), ...o });
test('tags find a project by the start of its name, but never guess between two', () => {
  const l = [{ id: '1', name: 'UniBlueprint' }, { id: '2', name: 'ACRION OS' }, { id: '3', name: 'Unify' }];
  assert.equal(findTag('fix login #uniblueprint', l).project.id, '1'); assert.equal(findTag('fix #acrionos login', l).text, 'fix login'); assert.equal(findTag('x #uni', l), null); assert.equal(findTag('x #unib', l).project.id, '1'); assert.equal(findTag('x #nope', l), null); assert.equal(findTag('#', l), null);
});
test('quick add files lines under a project', () => {
  const l = [{ id: 'p', name: 'Saiemsent' }], a = parseLine('fix login bug #saiemsent', T, l); assert.deepEqual([a.kind, a.value.title, a.value.project, a.value.date], ['task', 'Fix login bug', 'p', '']);
  assert.equal(parseLine('post video tomorrow #saiem', T, l).value.date, '2026-12-29'); const m = parseLine('got paid 45 #saiemsent', T, l); assert.deepEqual([m.kind, m.value.dir, m.value.cat, m.value.project], ['money', 'in', 'Sales', 'p']);
  assert.equal(parseLine('fix bug #other', T, l).value.title, 'Fix bug #other'); assert.equal(parseLine('buy milk', T, l).value.date, T);
});
test('tasks with no date never count as overdue or show in today, until they are done', () => {
  const a = t('a'), g = G(p(), a); assert.equal(g.agenda(T).length, 0); assert.equal(g.heat, 0); const o = outcome(g, a, T, 'done'); assert.equal(o.project, 'p'); assert.equal(G(p(), a, o).agenda(T).length, 1);
});
test('business money stays out of personal money', () => {
  const g = G(p({ biz: 'yes' }), { id: 'm1', k: 'money', dir: 'in', amount: 50, date: T, project: 'p' }, { id: 'm2', k: 'money', dir: 'out', amount: 20, date: T, project: 'p' }, { id: 'm3', k: 'money', dir: 'out', amount: 9, date: T }); assert.equal(g.money.length, 1); const s = projectStats(g, g.project[0], T); assert.deepEqual([s.in, s.out, s.min - s.mout], [50, 20, 30]);
});
test('next step, progress, and going quiet', () => {
  let g = G(p(), t('a'), t('b', { date: T })), s = projectStats(g, g.project[0], T); assert.equal(s.next.t, 'b'); assert.equal(s.quiet, true); assert.deepEqual([s.n, s.of, s.unit], [0, 2, 'tasks']);
  g = G(p({ steps: [{ id: '1', t: 'Launch', due: T }, { id: '2', t: 'x', done: true }] }), t('a', { u: ms(T) })); s = projectStats(g, g.project[0], T); assert.equal(s.quiet, false); assert.deepEqual([s.n, s.of, s.unit], [1, 2, 'milestones']); g = G(p({ status: 'paused' })); assert.equal(projectStats(g, g.project[0], T).quiet, false);
});
test('milestones and follow-ups land in the calendar, remind once, and stop when paused', () => {
  const st = { steps: [{ id: '1', t: 'Launch', due: T }] }, c = { id: 'c', k: 'client', project: 'p', name: 'Marta', stage: 'talking', next: T }, at = (h, m) => new Date(2026, 11, 28, h, m).getTime(); const g = G(p(st), c);
  assert.deepEqual(g.event.map((e) => e.title), ['UniBlueprint: Launch', 'Follow up with Marta']); assert.equal(remindersBetween(g, T, at(8, 59), at(9, 0)).length, 2); assert.equal(remindersBetween(g, T, at(9, 0), at(9, 1)).length, 0); assert.equal(G(p({ ...st, status: 'paused' }), c).event.length, 0);
});
test('a milestone earns XP and hits the boss', () => {
  const b = { id: 'b', k: 'boss', name: 'B', hp: 100, coins: 5, at: 1 }, P = p({ steps: [{ id: '1', t: 'Launch' }] }), g = G(P, b), o = milestoneOutcome(g, P, P.steps[0], T), n = G(P, b, o); assert.equal(n.boss.left, 40); assert.equal(n.xp, 60);
});
