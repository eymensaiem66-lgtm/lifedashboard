import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Plus, Check, X, Pencil, Flame, CalendarCheck2, Clock, Trophy, ChevronLeft, ChevronRight, Repeat, Undo2, Sparkles, Pause } from 'lucide-preact';
import { useApp, Card, Btn, IconBtn, Empty, STAT_ICON, cx } from '../ui.jsx';
import { addDays, fmt, relDay, keyOf } from '../dates.js';
import { isScheduled } from '../game.js';
import { habitStats, overall, weeksOf } from '../habits.js';
import { Title } from './plan.jsx';

const long = (k) => fmt(k, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), clock = (d) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const paint = (h) => h.color ? { '--hc': h.color } : undefined;

// As many weeks as fit, up to a year. With onPick, days can be chosen by click, tap or arrow keys.
function Heatmap({ days, label, max = 53, back = 0, onWeeks, pick, onPick }) {
  const { today } = useApp(), box = useRef(), [n, setN] = useState(() => Math.min(max, innerWidth < 600 ? 18 : 40));
  useLayoutEffect(() => { const f = () => { const w = box.current?.clientWidth; if (w) setN(Math.max(8, Math.min(max, Math.floor((w - 22) / (w < 520 ? 16.5 : 15))))); }; f(); const o = new ResizeObserver(f); o.observe(box.current); return () => o.disconnect(); }, [max]);
  useEffect(() => onWeeks?.(n), [n]);
  const { cols, months } = weeksOf(today, n, back), end = addDays(cols[n - 1], 6), lim = end < today ? end : today;
  const key = (e) => { const d = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); const k = addDays(pick || lim, pick ? d : 0); if (k >= cols[0] && k <= lim) onPick(k); };
  const grid = <div class="hm-cells" style={{ '--n': n }} {...(onPick ? { tabIndex: 0, role: 'group', 'aria-label': `${label}. Use the arrow keys to choose a day.`, onKeyDown: key, onClick: (e) => { const k = e.target.dataset?.k; if (k && k <= today) onPick(k); } } : { role: 'img', 'aria-label': label })}>
    {cols.map((c) => [0, 1, 2, 3, 4, 5, 6].map((j) => { const k = addDays(c, j), d = days[k]; return <i key={k} data-k={k} title={k <= today ? long(k) : undefined} class={cx(k > today ? 'fut' : !d ? 'pre' : d.s === 'done' ? `l${d.lv}` : d.s, k === today && 'now', k === pick && 'sel')} />; }))}</div>;
  return <div class="hm" ref={box}><div class="hm-days" aria-hidden="true">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div><div class="hm-main"><div class="hm-months" style={{ '--n': n }} aria-hidden="true">{months.map((m, i) => <span key={i}>{m}</span>)}</div>{grid}</div></div>;
}
const Scale = ({ a, b }) => <div class="hm-scale" aria-hidden="true"><span>{a}</span>{[1, 2, 3, 4].map((l) => <i key={l} class={`l${l}`} />)}<span>{b}</span></div>;

export function Habits() {
  const { g, w, today, act, edit } = useApp(), [open, setOpen] = useState(null);
  const list = g.task.filter((t) => t.type === 'habit').sort((a, b) => !!a.paused - !!b.paused || a.at - b.at), stats = useMemo(() => Object.fromEntries(list.map((h) => [h.id, habitStats(g, h, today)])), [g, today]), all = useMemo(() => overall(g, today), [g, today]);
  const show = (id) => { setOpen(id); document.getElementById('main')?.scrollTo(0, 0); }, one = list.find((h) => h.id === open);
  if (one) return <Detail key={one.id} h={one} s={stats[one.id]} onClose={() => show(null)} />;
  const add = <Btn kind="main" icon={Plus} onClick={() => edit('task', { type: 'habit' })}>New {w('habit').toLowerCase()}</Btn>, t = all[today];
  return <><Title sub={t?.due ? `${t.done} of ${t.due} done today` : list.length ? 'Nothing to repeat today' : null} action={list.length > 0 && add}>{w('habits')}</Title>
    {!list.length && <Card><Empty icon={Repeat} title="Start with one small thing"><p>Something you can do every day, like reading for ten minutes. Each day you do it fills in a square.</p>{add}</Empty></Card>}
    {list.length > 1 && <Card class="hm-all" title="Everything together" sub="How much of each day’s list you got done" action={<Scale a="Some" b="All" />}><Heatmap days={all} label="All habits over the last year" /></Card>}
    <div class="hlist">{list.map((h, i) => { const s = stats[h.id], log = g.logOf(h, today), I = STAT_ICON[h.stat] || Sparkles, due = isScheduled(h, today) && !h.paused;
      return <Card key={h.id} i={Math.min(i, 6)} class={cx('hcard', h.paused && 'off')}><div class="hhead" style={paint(h)}>
        <button type="button" class="hname" onClick={() => show(h.id)}><span class="hicon"><I size={18} /></span><span><b>{h.title}</b><small>{h.paused ? <><Pause size={12} />Paused</> : <><Flame size={13} />{s.streak} in a row{s.rate != null && <em>{s.rate}% this month</em>}</>}</small></span></button>
        {(due || log) && <button type="button" class={cx('hdo', log?.type)} aria-pressed={log?.type === 'done'} aria-label={log ? `Undo ${h.title}` : `Finish ${h.title}`} onClick={() => act.toggle(h, today)}>{log?.type === 'fail' ? <X size={20} /> : <Check size={20} />}</button>}</div>
        <button type="button" class="hmap" style={paint(h)} aria-label={`Open ${h.title}`} onClick={() => show(h.id)}><Heatmap days={s.days} label={`${s.total} times in total`} /></button></Card>; })}</div>
    {list.length > 0 && <div class="hm-foot"><Scale a="Day 1" b="14 days in a row" /></div>}</>;
}

function Detail({ h, s, onClose }) {
  const { g, w, act, edit, today } = useApp(), [back, setBack] = useState(0), [n, setN] = useState(20), [pick, setPick] = useState(null), [months, setMonths] = useState(2), I = STAT_ICON[h.stat] || Sparkles;
  const { first, last } = weeksOf(today, n, back), log = pick && g.logOf(h, pick), early = pick && pick < h.created && !log, move = (d) => { setBack(back + d); setPick(null); };
  const usual = s.usual == null ? null : clock(new Date(2026, 0, 5, 0, s.usual)).split(/\s/), by = Object.entries(Object.groupBy ? Object.groupBy(s.logs, (l) => l.date.slice(0, 7)) : s.logs.reduce((o, l) => { (o[l.date.slice(0, 7)] ??= []).push(l); return o; }, {}));
  const say = !pick ? 'Pick a day to change it' : early ? `Before you started, on ${fmt(h.created)}` : log?.type === 'done' ? 'Done' : log ? w('failed') : !isScheduled(h, pick) ? 'Not planned that day' : pick === today ? 'Not done yet' : 'Not done';
  return <div class="hdetail" style={paint(h)}>
    <header class="dhead"><button type="button" class="round" aria-label={`Edit ${h.title}`} onClick={() => edit('task', h)}><Pencil size={18} /></button><h1><I size={24} /><span>{h.title}</span></h1><button type="button" class="round" aria-label="Back to all habits" onClick={onClose}><X size={20} /></button></header>
    <section class="card tint"><Heatmap days={s.days} back={back} onWeeks={setN} label={`${h.title} history`} pick={pick} onPick={setPick} />
      <div class="pager"><button type="button" class="pill" aria-label="Earlier" disabled={first <= s.start} onClick={() => move(1)}><ChevronLeft size={18} /></button><span>{fmt(first, { day: 'numeric', month: 'short', ...(first.slice(0, 4) !== last.slice(0, 4) && { year: 'numeric' }) })} to {fmt(last, { day: 'numeric', month: 'short', year: 'numeric' })}</span><button type="button" class="pill" aria-label="Later" disabled={!back} onClick={() => move(-1)}><ChevronRight size={18} /></button></div>
      <div class="picked" aria-live="polite">{pick && <b>{long(pick)}</b>}<span>{say}</span>{pick && !early && <Btn icon={log ? Undo2 : Check} onClick={() => act.toggle(h, pick)}>{log ? 'Undo' : 'Mark done'}</Btn>}{early && <Btn icon={Pencil} onClick={() => edit('task', h)}>Change start</Btn>}</div></section>
    <div class="tiles">
      <section class="card tile"><h2><Flame size={17} />Streak</h2><strong>{s.streak}</strong><p>Longest: <b>{s.best}</b></p></section>
      <section class="card tile"><h2><CalendarCheck2 size={17} />Total</h2><strong>{s.total.toLocaleString()}</strong><p>Started: <b>{fmt(s.start, s.start.slice(0, 4) === today.slice(0, 4) ? undefined : { month: 'short', year: 'numeric' })}</b></p></section>
      <section class="card tile"><h2><Clock size={17} />Usual time</h2><strong>{usual ? usual[0] : '–'}</strong><p>{usual ? usual[1]?.toUpperCase() || 'On average' : 'Tick it on the day to see this'}</p></section>
      <section class="card tile"><h2><Trophy size={17} />{s.own ? 'Goal' : 'Next milestone'}</h2><strong>{Math.floor(s.progress * 100)}%</strong><p><b>{s.total}</b> of {s.target}</p><div class="track" role="progressbar" aria-label="Goal progress" aria-valuenow={s.total} aria-valuemax={s.target}><i style={{ width: `${s.progress * 100}%` }} /></div></section></div>
    <h2 class="rech">Records</h2>{!by.length && <p class="recnone">Your first one shows up here.</p>}
    {by.slice(0, months).map(([m, ls]) => <section key={m}><div class="recm"><span>{fmt(m + '-01', { month: 'long', year: 'numeric' })}</span><em>{ls.length}</em></div><ul class="card recs">{ls.map((l) => <li key={l.id}><b>{relDay(l.date, today)}</b><span>{l.at && keyOf(new Date(l.at)) === l.date ? clock(new Date(l.at)) : 'Added later'}</span></li>)}</ul></section>)}
    {by.length > months && <Btn class="wide" onClick={() => setMonths(months + 6)}>Show earlier months</Btn>}</div>;
}
