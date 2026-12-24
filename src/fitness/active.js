// The workout in progress. Kept on this device after every change, so closing the app loses nothing.
import { uid, pref } from '../store.js';
import { todayISO } from './dates.js';
import { workoutVolume, workoutSetCount } from './workout-math.js';
export const readActive = () => pref.get('active-workout');
export const writeActive = (w) => pref.set('active-workout', w);
export const makeSet = (weight = '', reps = '', type = 'normal') => ({ key: uid(), weight, reps, type, rpe: '', done: false });
export const blank = (o = {}) => ({ title: '', routine_id: '', started_at: Date.now(), performed_on: todayISO(), exercises: [], ...o });
export const entryFor = (ex, n = 3, last) => ({ key: uid(), name: ex.name, muscle_group: ex.muscle_group, superset: '', sets: seedSets(Array.from({ length: n }, () => makeSet()), last) });
export const fromRoutine = (r, index) => blank({ title: r.name, routine_id: r.id, exercises: (r.exercises || []).map((e) => entryFor(e, Math.max(1, +e.sets || 3), index.get(e.name))) });
export function performanceIndex(sessions) { // newest first
  const m = new Map();
  for (const w of sessions) for (const e of w.exercises || []) { if (!e.name || m.has(e.name)) continue; const s = (e.sets || []).filter((x) => x.done !== false && x.type !== 'warmup' && +x.reps > 0); if (s.length) m.set(e.name, s); }
  return m;
}
export function seedSets(sets, last) {
  if (!last?.length) return sets;
  return sets.map((s, i) => { if (s.done || s.weight !== '' || s.reps !== '') return s; const l = last[Math.min(i, last.length - 1)]; return { ...s, weight: String(l.weight ?? ''), reps: String(l.reps ?? '') }; });
}
export const lastLine = (last, unit) => last?.length ? `Last time: ${Math.max(...last.map((s) => +s.weight || 0))} ${unit} × ${last.map((s) => s.reps).join(', ')}` : '';
export const toNum = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const nonEmpty = (v) => v !== '' && v != null;
export function finished(w, now = Date.now()) { // the saved shape, or null when no set was ticked off
  const exercises = w.exercises.map((e) => ({ name: e.name, muscle_group: e.muscle_group, superset: e.superset || '', sets: e.sets.filter((s) => s.done && toNum(s.reps) > 0).map((s) => ({ weight: toNum(s.weight), reps: Math.round(toNum(s.reps)), type: s.type, rpe: nonEmpty(s.rpe) ? toNum(s.rpe) : null, done: true })) })).filter((e) => e.sets.length);
  if (!exercises.length) return null;
  return totals({ title: w.title.trim() || 'Workout', performed_on: w.performed_on, duration_seconds: w.backfill ? Math.max(0, toNum(w.minutes)) * 60 : Math.max(0, Math.round((now - w.started_at) / 1000)), routine_id: w.routine_id || '', notes: w.notes || '', exercises });
}
export const totals = (s) => ({ ...s, total_volume: Math.round(workoutVolume(s.exercises)), total_sets: workoutSetCount(s.exercises), muscle_groups: [...new Set(s.exercises.map((e) => e.muscle_group).filter(Boolean))] });
