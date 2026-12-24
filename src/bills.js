// Bills, subscriptions and savings pots
import { addDays, parseKey, keyOf } from './dates.js';
export const CYCLES = [['weekly', 'Every week'], ['fourweekly', 'Every 4 weeks'], ['monthly', 'Every month'], ['quarterly', 'Every 3 months'], ['yearly', 'Every year'], ['once', 'Just once']];
const PER_MONTH = { weekly: 52 / 12, fourweekly: 13 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, once: 0 };
export const perMonth = (b) => b.amount * (PER_MONTH[b.cycle] ?? 1);
export function dueAt(b, n) { // the nth due date, counted from the first one; the 31st becomes the last day of short months
  if (b.cycle === 'weekly') return addDays(b.first, 7 * n); if (b.cycle === 'fourweekly') return addDays(b.first, 28 * n);
  const d = parseKey(b.first), m = d.getMonth() + n * ({ monthly: 1, quarterly: 3, yearly: 12 }[b.cycle] || 1), last = new Date(d.getFullYear(), m + 1, 0).getDate();
  return keyOf(new Date(d.getFullYear(), m, Math.min(d.getDate(), last)));
}
export const paidId = (b, due) => `paid:${b.id}:${due}`;
export function dues(b, from, to, isPaid = () => false) {
  const out = [], max = b.cycle === 'once' ? 1 : 3000;
  for (let n = 0; n < max; n++) { const d = dueAt(b, n); if (d > to) break; if (d >= from) out.push({ date: d, paid: isPaid(paidId(b, d)) }); }
  return out;
}
export function nextDue(b, today, isPaid) {
  const max = b.cycle === 'once' ? 1 : 3000;
  for (let n = 0; n < max; n++) { const d = dueAt(b, n); if (b.stopped && d > b.stopped) return null; if (!isPaid(paidId(b, d))) return d; if (d > addDays(today, 800)) return null; }
  return null;
}
export function payment(b, due, at) { // paying writes a marker and a spending entry; fixed ids stop two devices doubling it
  return [{ id: paidId(b, due), k: 'paid', bill: b.id, due, at }, { id: `money:${paidId(b, due)}`, k: 'money', dir: 'out', amount: b.amount, cat: b.cat || 'Home', note: b.name, date: due, bill: b.id, at }];
}
export const autoDue = (bills, today, isPaid) => bills.filter((b) => b.auto).flatMap((b) => dues(b, b.first, b.stopped && b.stopped < today ? b.stopped : today, isPaid).filter((d) => !d.paid && d.date >= addDays(today, -400)).map((d) => [b, d.date]));
