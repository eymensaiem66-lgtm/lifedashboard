import { useMemo, useState } from 'preact/hooks';
import { CornerDownLeft, ListChecks, CalendarDays, Wallet, Dumbbell, Moon, Pencil } from 'lucide-preact';
import { parseLine } from '../capture.js';
import { relDay, fmt } from '../dates.js';
const N = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const KINDS = { task: [ListChecks, 'Task'], event: [CalendarDays, 'Event'], money: [Wallet, 'Money'], workout: [Dumbbell, 'Activity'], sleep: [Moon, 'Sleep'], note: [Pencil, 'Journal'] };
export function describe(p, today, w = (k) => k) {
  const v = p.value, day = v.date && relDay(v.date, today), money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { task: () => [v.title, v.type === 'habit' ? (v.days.length ? v.days.map((d) => N[d]).join(', ') : 'Every day') : day, v.time, v.diff === 'medium' ? '' : v.diff === 'hard' ? 'Hard' : 'Easy', w(v.stat)], event: () => [v.title, day, v.time || 'All day'], money: () => [v.note || v.cat, `${v.dir === 'in' ? 'Received' : 'Spent'} ${money(v.amount)}`, v.cat, day], workout: () => [v.what, `${v.mins} min`, day], sleep: () => [`${v.sleep} hours`, day], note: () => [v.note, day] }[p.kind]().filter(Boolean);
}
const TRY = ['gym tomorrow 6pm', 'spent 12.50 on lunch', 'read every day at 9pm', 'dentist 14 jan 2:30pm', 'slept 7.5h'];
export function CaptureBox({ today, w, onSave, onEscape, children }) {
  const [t, setT] = useState(''), p = useMemo(() => parseLine(t, today), [t, today]), [I, kind] = p ? KINDS[p.kind] : [], d = p && describe(p, today, w);
  return <form class="capture" onSubmit={(e) => { e.preventDefault(); if (p) onSave(p, t); }} onKeyDown={(e) => e.key === 'Escape' && onEscape?.()}>
    <div class="capline"><input data-first autoFocus aria-label="Quick add" placeholder="Try “gym tomorrow 6pm”" maxLength={300} autocomplete="off" value={t} onInput={(e) => setT(e.currentTarget.value)} /><button type="submit" class="btn main" disabled={!p}><CornerDownLeft size={16} />Add</button></div>
    <div class="capout" aria-live="polite">{p ? <><I size={18} /><b>{d[0]}</b><span class="tag">{kind}</span>{d.slice(1).map((x) => <span key={x} class="tag soft">{x}</span>)}</> : <div class="captry">{TRY.map((x) => <button type="button" key={x} onClick={() => setT(x)}>{x}</button>)}</div>}</div>{children?.(p)}
  </form>;
}
