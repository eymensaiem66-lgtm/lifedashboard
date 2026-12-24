// The weekly review and the patterns in it. Averages over your own log; nothing leaves the device.
import { addDays, range, weekday } from './dates.js';
import { isScheduled, logId } from './game.js';
const avg = (l) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0, r1 = (n) => Math.round(n * 10) / 10;
export const NAMES = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
export function weekReview(g, start, today) {
  const span = (s) => { const ks = Array.from({ length: 7 }, (_, i) => addDays(s, i)).filter((k) => k <= today), v = ks.map((k) => g.vitals[k]).filter(Boolean), inn = (k) => ks.includes(k);
    return { ks, done: ks.reduce((n, k) => n + (g.days[k]?.done || 0), 0), workouts: g.session.filter((x) => inn(x.performed_on)).length + g.workout.filter((x) => inn(x.date)).length, sleep: r1(avg(v.map((x) => x.sleep).filter((x) => x != null))), mood: r1(avg(v.map((x) => x.mood).filter(Boolean))), spent: g.money.filter((x) => x.dir === 'out' && inn(x.date)).reduce((n, x) => n + x.amount, 0) }; };
  const now = span(start), before = span(addDays(start, -7)), end = addDays(start, 6);
  const habits = g.task.filter((t) => t.type === 'habit').map((t) => { const ks = now.ks.filter((k) => isScheduled(t, k)); return { id: t.id, title: t.title, due: ks.length, done: ks.filter((k) => g.logOf(t, k)?.type === 'done').length }; }).filter((h) => h.due && (h.done || !g.task.find((t) => t.id === h.id).paused)).sort((a, b) => b.done / b.due - a.done / a.due);
  const slipped = g.task.filter((t) => t.type === 'once' && t.date >= start && t.date <= end && t.date < today && !g.logOf(t, t.date)), missed = g.logs.filter((l) => l.type === 'fail' && now.ks.includes(l.date));
  const best = now.ks.map((k) => [k, g.days[k]?.done || 0]).sort((a, b) => b[1] - a[1])[0];
  return { start, end, now, before, habits, slipped, missed, best: best?.[1] ? best[0] : null, wins: g.done.filter((l) => now.ks.includes(l.date) && (l.session || !g.task.some((t) => t.id === l.task && t.type === 'habit'))).slice(-6).reverse() };
}
// Only says something when both sides have at least five days and the gap is worth mentioning
export function patterns(g, today) {
  const ks = range(addDays(today, -1), 56).filter((k) => g.days[k] || g.vitals[k]), out = [], done = (k) => g.days[k]?.done || 0;
  const compare = (yes, no, f, say, gap = .2) => { const a = ks.filter(yes).map(f).filter((x) => x != null), b = ks.filter(no).map(f).filter((x) => x != null); if (a.length < 5 || b.length < 5) return; const x = avg(a), y = avg(b), d = (x - y) / Math.max(.5, y); if (Math.abs(d) >= gap) out.push({ size: Math.abs(d), ...say(r1(x), r1(y), x > y), days: `${a.length} days against ${b.length}` }); };
  const S = (k) => g.vitals[k]?.sleep, trained = new Set([...g.session.map((x) => x.performed_on), ...g.workout.map((x) => x.date)]);
  compare((k) => S(k) >= 7, (k) => S(k) != null && S(k) < 7, done, (x, y, up) => ({ title: up ? 'You get more done after 7+ hours of sleep' : 'You get more done on shorter sleep', text: `${x} things a day with 7+ hours, ${y} with less.` }));
  compare((k) => trained.has(k), (k) => !trained.has(k), (k) => g.vitals[k]?.mood || null, (x, y, up) => ({ title: up ? 'Your mood is better on training days' : 'Your mood dips on training days', text: `${x} out of 5 when you train, ${y} when you don’t.` }), .1);
  compare((k) => g.vitals[k]?.mood >= 4, (k) => g.vitals[k]?.mood && g.vitals[k].mood <= 3, done, (x, y, up) => ({ title: up ? 'Good days and productive days go together' : 'You do more on your lower days', text: `${x} things on good days, ${y} on the rest.` }));
  const all = range(addDays(today, -1), 56).filter((k) => k >= (Object.keys(g.days).sort()[0] || today)), wd = NAMES.map((n, i) => { const l = all.filter((k) => weekday(k) === i).map(done); return { n, c: l.length, v: avg(l) }; }).filter((x) => x.c >= 3).sort((a, b) => b.v - a.v);
  if (wd.length === 7 && wd[0].v >= wd[6].v * 1.4 && wd[0].v - wd[6].v >= .8) out.push({ size: .3, title: `${wd[0].n} are your strongest day`, text: `${r1(wd[0].v)} things on average. ${wd[6].n} are the quietest, with ${r1(wd[6].v)}.`, days: `${all.length} days` });
  const T = { morning: 0, afternoon: 0, evening: 0 }; let n = 0; for (const l of g.done) if (l.task && l.date >= addDays(today, -56)) { const h = new Date(l.at).getHours(); T[h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening']++; n++; }
  const top = Object.entries(T).sort((a, b) => b[1] - a[1])[0]; if (n >= 20 && top[1] / n >= .5) out.push({ size: .25, title: `You tick most things off in the ${top[0]}`, text: `${Math.round(top[1] / n * 100)}% of the last ${n}.`, days: `${n} things` });
  return out.sort((a, b) => b.size - a.size);
}
