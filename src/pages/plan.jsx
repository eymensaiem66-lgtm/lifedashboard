import { useState } from 'preact/hooks';
import { Plus, ChevronLeft, ChevronRight, ListChecks, Target, Check, X, Pencil, Trash2, CalendarDays } from 'lucide-preact';
import { useApp, Card, Btn, Seg, TaskRow, Empty, IconBtn, Menu, Meter, cx } from '../ui.jsx';
import { addDays, fmt, parseKey, keyOf, weekday, relDay } from '../dates.js';
import { STATS } from '../game.js';
export const Title = ({ children, sub, action }) => <div class="title"><div><h1>{children}</h1>{sub && <p>{sub}</p>}</div>{action}</div>;

export function Tasks() {
  const { g, w, today, edit, agendaToday, rpg } = useApp(); const [tab, setTab] = useState('today'), [stat, setStat] = useState('');
  const pass = (t) => !stat || t.stat === stat;
  const upcoming = g.task.filter((t) => t.type === 'once' && t.date > today && !g.logOf(t, t.date) && pass(t)).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const past = g.logs.filter((l) => !stat || l.stat === stat).slice(-60).reverse();
  const none = (t) => <Empty icon={ListChecks} title={t}><Btn kind="main" icon={Plus} onClick={() => edit('task', tab === 'habits' ? { type: 'habit' } : tab === 'next' ? { date: addDays(today, 1) } : {})}>{w('newTask')}</Btn></Empty>;
  const now = agendaToday.filter(pass), hab = g.task.filter((t) => t.type === 'habit' && pass(t));
  return <><Title sub={`${now.filter((t) => !g.logOf(t, today)).length} left today`}>{w('tasks')}</Title>
    <div class="filters"><Seg label="Show" value={tab} onChange={setTab} options={[['today', 'Today'], ['next', 'Upcoming'], ['habits', 'Repeating'], ['past', 'History']]} /><select aria-label="Area" value={stat} onChange={(e) => setStat(e.currentTarget.value)}><option value="">All areas</option>{STATS.map((s) => <option key={s} value={s}>{w(s)}</option>)}</select></div>
    <Card>
      {tab === 'today' && (now.length ? <ul class="tasks">{now.map((t) => <TaskRow key={t.id} task={t} date={today} />)}</ul> : none('Nothing here for today'))}
      {tab === 'next' && (upcoming.length ? <ul class="tasks">{upcoming.map((t) => <TaskRow key={t.id} task={t} date={t.date} />)}</ul> : none('Nothing coming up'))}
      {tab === 'habits' && (hab.length ? <ul class="habits">{hab.map((t) => <li key={t.id} class={t.paused ? 'off' : ''}><button type="button" class="hb" onClick={() => edit('task', t)}><b>{t.title}</b><small>{t.paused ? 'Paused' : `${g.streaks[t.id]} in a row`}</small></button><div class="heat" role="img" aria-label={`${g.done.filter((l) => l.task === t.id && l.date > addDays(today, -28)).length} times in the last 4 weeks`}>{Array.from({ length: 28 }, (_, i) => addDays(today, i - 27)).map((k) => <i key={k} class={cx(g.logOf(t, k)?.type, k === today && 'now')} title={fmt(k)} />)}</div></li>)}</ul> : none('No repeating ones yet'))}
      {tab === 'past' && (past.length ? <ul class="past">{past.map((l) => <li key={l.id} class={l.type}><span>{l.type === 'done' ? <Check size={15} /> : <X size={15} />}</span><b>{l.title}</b><small>{relDay(l.date, today)}</small><em>{l.type === 'done' ? (rpg ? `+${l.xp} XP` : 'Done') : w('failed')}</em></li>)}</ul> : none('Nothing finished yet'))}
    </Card></>;
}

export function Calendar() {
  const { g, w, today, edit, rpg } = useApp(); const [m, setM] = useState(today.slice(0, 7) + '-01'), [pick, setPick] = useState(today);
  const first = parseKey(m), start = addDays(m, -((weekday(m) + 6) % 7)), move = (n) => setM(keyOf(new Date(first.getFullYear(), first.getMonth() + n, 1)));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)), evs = (k) => g.event.filter((e) => e.date === k).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const once = (k) => g.task.filter((t) => t.type === 'once' && t.date === k), list = pick < today ? g.task.filter((t) => g.logOf(t, pick)?.date === pick || (t.type === 'once' && t.date === pick)) : g.agenda(pick);
  return <><Title action={<Btn icon={Plus} onClick={() => edit('event', { date: pick })}>New event</Btn>}>{w('calendar')}</Title><div class="cal">
    <Card title={first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} action={<div class="row"><IconBtn icon={ChevronLeft} label="Previous month" onClick={() => move(-1)} /><Btn kind="ghost" onClick={() => { setM(today.slice(0, 7) + '-01'); setPick(today); }}>Today</Btn><IconBtn icon={ChevronRight} label="Next month" onClick={() => move(1)} /></div>}>
      <div class="month"><>{cells.slice(0, 7).map((k) => <span key={'h' + k} class="wd">{fmt(k, { weekday: 'short' })}</span>)}</>{cells.map((k) => { const e = evs(k), o = once(k), n = g.days[k]?.done; return <button type="button" key={k} class={cx(k.slice(0, 7) !== m.slice(0, 7) && 'out', k === today && 'today')} aria-pressed={k === pick} aria-label={`${fmt(k, { day: 'numeric', month: 'long' })}, ${e.length} events, ${o.length} ${w('tasks').toLowerCase()}`} onClick={() => setPick(k)}><b>{+k.slice(8)}</b><span>{[...e.map((x) => ['ev', x.title, x.id]), ...o.map((x) => ['tk', x.title, x.id])].slice(0, 2).map(([c, t, id]) => <em key={id} class={c}>{t}</em>)}</span>{n > 0 && <i>{n}</i>}</button>; })}</div>
    </Card>
    <Card title={relDay(pick, today)} sub={g.days[pick] ? (rpg ? `${g.days[pick].xp} XP earned` : `${g.days[pick].done} done`) : null}>
      {evs(pick).length > 0 && <ul class="slots">{evs(pick).map((e) => <li key={e.id}><button type="button" onClick={() => edit('event', e)}><time>{e.time || 'All day'}</time><b>{e.title}</b></button></li>)}</ul>}
      {list.length > 0 && <ul class="tasks">{list.map((t) => <TaskRow key={t.id} task={t} date={pick} />)}</ul>}
      {!evs(pick).length && !list.length && <Empty icon={CalendarDays} title="Nothing planned" />}<div class="row"><Btn icon={Plus} onClick={() => edit('task', { date: pick < today ? today : pick })}>{w('newTask')}</Btn></div>
    </Card></div></>;
}

export function Goals() {
  const { g, w, today, edit, act, rpg } = useApp();
  return <><Title sub="Break it into steps, then tick them off." action={<Btn kind="main" icon={Plus} onClick={() => edit('goal')}>New {w('goal')}</Btn>}>{w('goals')}</Title>
    {!g.goal.length && <Card><Empty icon={Target} title={`No ${w('goals').toLowerCase()} yet`}><Btn kind="main" icon={Plus} onClick={() => edit('goal')}>New {w('goal')}</Btn></Empty></Card>}
    <div class="goals">{g.goal.sort((a, b) => a.at - b.at).map((o, i) => <Goal key={o.id} {...{ o, i, g, w, today, edit, act, rpg }} />)}</div></>;
}
function Goal({ o, i, g, w, today, edit, act, rpg }) {
  const [t, setT] = useState(''); const steps = o.steps || [], n = steps.filter((s) => s.done).length, linked = g.done.filter((l) => l.goal === o.id), xp = linked.reduce((a, l) => a + l.xp, 0), days = o.due ? Math.round((parseKey(o.due) - parseKey(today)) / 864e5) : null;
  const set = (s) => act.patch(o.id, { steps: s });
  return <Card i={i} title={o.title} sub={o.why} class={steps.length && n === steps.length ? 'complete' : ''} action={<Menu label={`More for ${o.title}`} items={[[Pencil, 'Edit', () => edit('goal', o)], [Trash2, 'Delete', () => act.remove(o)]]} />}>
    <Meter kind="xp" value={n} max={steps.length || 1} label={steps.length && n === steps.length ? 'Complete' : 'Steps'} text={`${n} of ${steps.length}`} />
    <ul class="steps">{steps.map((s) => <li key={s.id}><label><input type="checkbox" checked={s.done} onChange={() => set(steps.map((x) => x.id === s.id ? { ...x, done: !x.done } : x))} /><span>{s.t}</span></label><IconBtn icon={X} label={`Remove ${s.t}`} onClick={() => set(steps.filter((x) => x.id !== s.id))} /></li>)}</ul>
    <form class="addstep" onSubmit={(e) => { e.preventDefault(); if (t.trim()) { set([...steps, { id: Date.now().toString(36), t: t.trim(), done: false }]); setT(''); } }}><input value={t} maxLength={140} onInput={(e) => setT(e.currentTarget.value)} placeholder="Add a step" aria-label={`Add a step to ${o.title}`} /><button class="btn soft" type="submit">Add</button></form>
    <footer><span>{rpg ? `${xp} XP from linked ${w('tasks').toLowerCase()}` : `${linked.length} linked ${linked.length === 1 ? 'task' : 'tasks'} done`}</span>{days != null && <span class={days < 0 && n < steps.length ? 'warn' : ''}>{days < 0 ? `${-days} ${days === -1 ? 'day' : 'days'} past target` : days === 0 ? 'Due today' : `${days} ${days === 1 ? 'day' : 'days'} left`}</span>}<Btn kind="ghost" icon={Plus} onClick={() => edit('task', { goal: o.id })}>{w('newTask')}</Btn></footer>
  </Card>;
}
