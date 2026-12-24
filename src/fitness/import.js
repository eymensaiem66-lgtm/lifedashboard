// Reads the JSON file from Forge's Export screen. Ids come from Forge, so importing twice never makes duplicates.
import { totals } from './active.js';
const DATE = /^\d{4}-\d{2}-\d{2}$/, day = (v) => (v || '').slice(0, 10), n = (v) => v === '' || v == null || !Number.isFinite(+v) ? null : +v, text = (v) => typeof v === 'string' ? v : '';
export function readForge(raw) {
  const o = JSON.parse(raw);
  if (o?.app !== 'Forge') throw new Error('That isn’t a Forge export. In Forge, open Export and choose JSON.');
  const out = [], skipped = { n: 0 }, key = (p, r, i) => `forge-${p}-${String(r.id || `${day(r.performed_on || r.logged_on)}-${i}`).replace(/\//g, '-')}`, at = (r) => Date.parse(r.created_date) || Date.now();
  const exs = (l, sets) => (Array.isArray(l) ? l : []).filter((e) => text(e?.name)).map((e) => ({ name: e.name, muscle_group: text(e.muscle_group), ...sets(e) }));
  (o.workouts || []).forEach((w, i) => {
    if (!DATE.test(day(w.performed_on))) { skipped.n++; return; }
    const exercises = exs(w.exercises, (e) => ({ superset: text(e.superset), sets: (Array.isArray(e.sets) ? e.sets : []).filter((s) => s && s.done !== false).map((s) => ({ weight: n(s.weight) || 0, reps: n(s.reps) || 0, type: text(s.type) || 'normal', rpe: n(s.rpe), done: true })) }));
    const s = { id: key('w', w, i), k: 'session', at: at(w), title: text(w.title) || 'Workout', performed_on: day(w.performed_on), duration_seconds: n(w.duration_seconds) || 0, routine_id: w.routine_id ? `forge-r-${w.routine_id}` : '', notes: text(w.notes), exercises };
    out.push(exercises.length ? totals(s) : { ...s, total_volume: n(w.total_volume) || 0, total_sets: n(w.total_sets) || 0, muscle_groups: Array.isArray(w.muscle_groups) ? w.muscle_groups : [] });
  });
  (o.routines || []).forEach((r, i) => { if (text(r.name)) out.push({ id: key('r', r, i), k: 'routine', at: at(r), name: r.name, folder: text(r.folder), notes: text(r.notes), exercises: exs(r.exercises, (e) => ({ sets: Array.isArray(e.sets) ? e.sets.length : n(e.sets) || 3 })) }); });
  (o.body_metrics || []).forEach((m, i) => { const d = day(m.logged_on || m.created_date); if (DATE.test(d) && (n(m.weight_kg) || n(m.resting_hr))) out.push({ id: key('b', m, i), k: 'body', at: at(m), date: d, weight: n(m.weight_kg), hr: n(m.resting_hr) }); });
  const moods = {}; (o.moods || []).forEach((m) => { const d = day(m.logged_on || m.created_date); if (DATE.test(d) && n(m.score)) moods[d] = { mood: Math.min(5, Math.max(1, Math.round(n(m.score)))), note: text(m.note) }; });
  return { items: out, moods, count: { workouts: out.filter((x) => x.k === 'session').length, routines: out.filter((x) => x.k === 'routine').length, body: out.filter((x) => x.k === 'body').length, moods: Object.keys(moods).length }, skipped: skipped.n };
}
