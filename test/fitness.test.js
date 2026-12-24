import test from 'node:test';
import assert from 'node:assert/strict';
const box = {}; globalThis.localStorage ??= { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: (k) => { delete box[k]; } };
const { readForge } = await import('../src/fitness/import.js');
const { blank, entryFor, finished, performanceIndex, fromRoutine } = await import('../src/fitness/active.js');
const { nextSessionSuggestion, personalRecords, detectPlateaus, blockProgress } = await import('../src/fitness/training-intelligence.js');
const { LIBRARY, allExercises } = await import('../src/fitness/library.js');
const { targetsFor } = await import('../src/fitness/muscle-heat.js');
const { derive, workoutOutcome } = await import('../src/game.js');
const S = (id, date, w, reps, name = 'Lat Pulldown') => ({ id, k: 'session', at: 1, title: 'T', performed_on: date, duration_seconds: 60, total_volume: w * reps, total_sets: 1, muscle_groups: ['Back'], exercises: [{ name, muscle_group: 'Back', sets: [{ weight: w, reps, type: 'normal', done: true }] }] });

test('finishing keeps only ticked sets, accepts comma decimals and skips warm-ups in totals', () => {
  const e = entryFor({ name: 'Back Squat', muscle_group: 'Quads' }, 3);
  Object.assign(e.sets[0], { weight: '40', reps: '8', type: 'warmup', done: true }); Object.assign(e.sets[1], { weight: '82,5', reps: '5', rpe: '8', done: true }); Object.assign(e.sets[2], { weight: '82,5', reps: '5' });
  const w = finished(blank({ started_at: 0, exercises: [e] }), 90000);
  assert.equal(w.exercises[0].sets.length, 2); assert.equal(w.exercises[0].sets[1].weight, 82.5); assert.equal(w.total_volume, 413); assert.equal(w.total_sets, 1); assert.equal(w.duration_seconds, 90);
  assert.equal(finished(blank({ exercises: [entryFor({ name: 'x' }, 1)] })), null);
});
test('a routine starts from last time’s numbers', () => {
  const w = fromRoutine({ id: 'r', name: 'Pull', exercises: [{ name: 'Lat Pulldown', muscle_group: 'Back', sets: 2 }] }, performanceIndex([S('b', '2026-12-02', 60, 8), S('a', '2026-12-01', 50, 8)]));
  assert.deepEqual(w.exercises[0].sets.map((s) => [s.weight, s.reps, s.done]), [['60', '8', false], ['60', '8', false]]);
});
test('coach, records, plateaus and blocks', () => {
  assert.equal(nextSessionSuggestion([{ weight: 60, reps: 8, done: true }], 'Back').weight, 62.5);
  const up = [S('a', '2026-11-01', 50, 8), S('b', '2026-11-08', 55, 8)]; assert.deepEqual(personalRecords(up).filter((r) => r.type === 'weight').map((r) => r.weight), [55, 50]);
  const flat = ['2026-10-01', '2026-10-08', '2026-10-15', '2026-10-22', '2026-10-29', '2026-11-05'].map((d, i) => S('p' + i, d, 60, 8)); assert.equal(detectPlateaus(flat).length, 1);
  assert.equal(blockProgress({ start_date: '2026-10-01', weeks: 4, sessions_per_week: 1 }, flat, '2026-10-20').completed, 4);
});
test('every built-in exercise has a name, a muscle and a place on the body map', () => {
  assert.ok(LIBRARY.length > 150); assert.equal(new Set(LIBRARY.map((e) => e.name.toLowerCase())).size, LIBRARY.length);
  for (const e of LIBRARY) { assert.ok(e.equipment, e.name); assert.ok(targetsFor(e).primary.length, e.name); }
  assert.ok(allExercises({ exercise: [], session: [S('z', '2026-01-01', 1, 1, 'My odd lift')], routine: [] }).some((e) => e.name === 'My odd lift'));
});
test('Forge export: imports everything, twice makes no duplicates, survives odd rows', () => {
  const f = JSON.stringify({ app: 'Forge', workouts: [{ id: 'w1', title: 'Full upper quick', performed_on: '2026-11-15', duration_seconds: 3060, routine_id: 'r1', exercises: [{ name: 'Lat Pulldown', muscle_group: 'Back', sets: [{ weight: 60, reps: 8, type: 'normal', done: true }, { weight: 55, reps: 8, done: false }] }] }, { id: 'w2', title: 'Backfill', performed_on: '2026-11-16', exercises: [], total_volume: 900, total_sets: 9, muscle_groups: ['Chest'] }, { id: 'bad' }], routines: [{ id: 'r1', name: 'Upper', exercises: [{ name: 'Lat Pulldown', muscle_group: 'Back', sets: 3 }] }], body_metrics: [{ id: 'b', logged_on: '2026-11-15', weight_kg: 80 }], moods: [{ logged_on: '2026-11-15', score: 4, note: 'ok' }] });
  const a = readForge(f), b = readForge(f); assert.deepEqual(a.items.map((i) => i.id), b.items.map((i) => i.id)); assert.deepEqual(a.count, { workouts: 2, routines: 1, body: 1, moods: 1 }); assert.equal(a.skipped, 1);
  const w = a.items[0]; assert.equal(w.total_volume, 480); assert.equal(w.exercises[0].sets.length, 1); assert.equal(w.routine_id, 'forge-r-r1'); assert.equal(a.items[1].total_volume, 900);
  assert.throws(() => readForge('{"app":"Other"}'), /Forge export/);
});
test('a workout earns XP once, and hits the current boss', () => {
  const T = '2026-12-24', boss = { id: 'b', k: 'boss', hp: 500, coins: 1, at: 1 }, s = { ...S('s', T, 60, 8), total_sets: 12 }, l = workoutOutcome(derive({ b: boss }, T), s, 5), g = derive({ b: boss, s, [l.id]: l }, T);
  assert.equal(g.xp, 56); assert.equal(g.bosses[0].taken, 56); assert.equal(g.session.length, 1); assert.equal(g.stats.body, 56);
});
