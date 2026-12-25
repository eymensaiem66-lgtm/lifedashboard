// Everything the Habits page shows, worked out from the saved history.
import { addDays, weekday, keyOf, parseKey } from './dates.js';
import { isScheduled, logId } from './game.js';

export const COLORS = [['', 'Theme colour'], ['#ff4d67', 'Rose'], ['#f2762e', 'Orange'], ['#d99a00', 'Gold'], ['#22a861', 'Green'], ['#0fa3a3', 'Teal'], ['#3b82f6', 'Blue'], ['#8b5cf6', 'Violet'], ['#d946c4', 'Magenta']];
const MILESTONES = [7, 21, 50, 100, 200, 365, 500, 750, 1000];
// The longer the run a day belongs to, the stronger its square: from day 1, 3, 7 and 14
export const strength = (run) => run >= 14 ? 4 : run >= 7 ? 3 : run >= 3 ? 2 : 1;

export function habitStats(g, h, today) {
  const logs = g.logs.filter((l) => l.task === h.id && l.type === 'done').sort((a, b) => a.date.localeCompare(b.date));
  const start = [h.created, logs[0]?.date].filter(Boolean).sort()[0] || today, days = {};
  let run = 0, best = 0, due30 = 0, done30 = 0; const from30 = addDays(today, -29);
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const log = g.logOf(h, d), on = isScheduled(h, d);
    if (log?.type === 'done') { run++; best = Math.max(best, run); days[d] = { s: 'done', lv: strength(run) }; } else if (log) { run = 0; days[d] = { s: 'fail' }; } else if (!on) days[d] = { s: 'off' }; else if (d === today) days[d] = { s: 'open' }; else { run = 0; days[d] = { s: 'miss' }; }
    if (d >= from30 && (on || log) && days[d].s !== 'open') { due30++; if (days[d].s === 'done') done30++; }
  }
  // Usual time, averaged round the clock so 23:50 and 00:10 make midnight. Days filled in later don't count.
  const live = logs.filter((l) => l.at && keyOf(new Date(l.at)) === l.date); let x = 0, y = 0;
  for (const l of live) { const t = new Date(l.at), a = (t.getHours() * 60 + t.getMinutes()) / 1440 * 2 * Math.PI; x += Math.cos(a); y += Math.sin(a); }
  const usual = live.length ? (Math.round(Math.atan2(y, x) / (2 * Math.PI) * 1440) + 1440) % 1440 : null;
  const total = logs.length, target = +h.target || MILESTONES.find((m) => m > total) || Math.ceil((total + 1) / 500) * 500;
  return { days, start, total, best, streak: g.streaks[h.id] || 0, rate: due30 ? Math.round(done30 / due30 * 100) : null, usual, target, own: !!+h.target, progress: Math.min(1, total / target), logs: logs.reverse() };
}

// All habits together: how much of each day's list got done
export function overall(g, today) {
  const hs = g.habits, days = {}; if (!hs.length) return days;
  const start = hs.map((h) => h.created).sort()[0];
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const due = hs.filter((h) => isScheduled(h, d) || g.logOf(h, d)), done = due.filter((h) => g.logOf(h, d)?.type === 'done').length;
    days[d] = { done, due: due.length, s: !due.length ? 'off' : done ? 'done' : d === today ? 'open' : 'miss', lv: done ? Math.ceil(done / due.length * 4) : 0 };
  }
  return days;
}

// n columns of Monday-to-Sunday weeks, ending `back` pages before the current week
export function weeksOf(today, n, back = 0) {
  const last = addDays(today, -((weekday(today) + 6) % 7) - back * n * 7), first = addDays(last, -(n - 1) * 7);
  const cols = Array.from({ length: n }, (_, i) => addDays(first, i * 7));
  const firsts = cols.map((c) => [0, 1, 2, 3, 4, 5, 6].map((j) => addDays(c, j)).find((k) => k.endsWith('-01'))), soon = firsts.slice(1, 3).some(Boolean); // a part month at the left edge only gets a name if there's room
  const months = cols.map((c, i) => { const d = firsts[i] || (i === 0 && !soon ? c : null); return d && i < n - 1 ? parseKey(d).toLocaleDateString(undefined, { month: 'short' }) : ''; });
  return { first, last: back ? addDays(last, 6) : today, cols, months };
}
export { logId };
