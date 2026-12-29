// Works out which reminders fall between two moments. Kept apart from the clock so it can be tested.
import { addDays, weekday, parseKey } from './dates.js';
import { nextDue } from './bills.js';
export function remindersBetween(g, today, from, to, { lead = 10 } = {}) {
  const out = [], at = (date, time, before = 0) => { const [h, m] = time.split(':').map(Number), d = parseKey(date); d.setHours(h, m, 0, 0); return d.getTime() - before * 6e4; };
  const add = (key, when, title, body, page) => { if (when > from && when <= to) out.push({ key, when, title, body, page }); };
  for (const date of [today, addDays(today, 1)]) { // tomorrow too: a 00:05 event is due tonight
    for (const t of g.agenda(date)) if (t.time && (t.type === 'habit' || t.date === date) && !g.logOf(t, date)) add(`t:${t.id}:${date}`, at(date, t.time), t.title, t.time, 'tasks');
    for (const e of g.event) if (e.date === date && e.time && !e.cont) add(`e:${e.id}:${date}`, at(date, e.time, lead), e.title, lead ? `Starts at ${e.time}` : e.time, 'calendar');
  }
  for (const b of g.bill) if (!b.auto) { const d = nextDue(b, today, g.isPaid); if (d === today) add(`b0:${b.id}:${d}`, at(today, '09:00'), `${b.name} is due today`, 'Open Money to mark it paid', 'money'); if (d === addDays(today, 1)) add(`b1:${b.id}:${d}`, at(today, '09:00'), `${b.name} is due tomorrow`, '', 'money'); }
  for (const e of g.event) if (e.ext === 'project' && e.date === today) add(`p:${e.id}:${today}`, at(today, '09:00'), e.title, 'Today', 'projects');
  if (weekday(today) === 0) add(`r:${today}`, at(today, '18:00'), 'Your week is ready to review', 'See what you did and plan the next one', 'review');
  return out.sort((a, b) => a.when - b.when);
}
