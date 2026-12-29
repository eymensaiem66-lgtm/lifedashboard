import { useState } from 'preact/hooks';
import { Plus, ArrowUpRight, Flame, Coins, Heart, Zap, ListChecks, HeartPulse, Gift, Wallet, Target, CalendarPlus, Dumbbell, Moon, Receipt, CalendarCheck, Contact } from 'lucide-preact';
import { useApp, Card, Btn, Seg, TaskRow, Empty, STAT_ICON, Meter, IconBtn, cx } from '../ui.jsx';
import { Roll, Ring, Spark, Bars, Donut, colorOf } from '../charts.jsx';
import { headline } from '../words.js';
import { STATS } from '../game.js';
import { range, weekOf, fmt, parseKey, weekday, addDays, relDay } from '../dates.js';
import { City, BossArt, KanjiText, EnmaMark, Barcode, CoastStrip } from '../art.jsx';
import { nextDue } from '../bills.js';
import { projectStats, sorted } from '../projects.js';
import { Tile } from './projects.jsx';
import { CheckIn } from './life.jsx';

export const xpSeries = (g, today, n, f = 'xp') => range(today, n).map((k) => ({ key: k, v: g.days[k]?.[f] || 0, label: fmt(k, { weekday: 'short', day: 'numeric', month: 'short' }), short: n <= 7 ? fmt(k, { weekday: 'short' }) : fmt(k) }));

export function Dashboard() {
  const { g, w, today, rpg, css, set, edit, go, agendaToday, openProject } = useApp();
  const [span, setSpan] = useState(7), [pick, setPick] = useState(today);
  const list = agendaToday.map((t) => ({ t, log: g.logOf(t, today) })), done = list.filter((x) => x.log?.type === 'done').length, pct = list.length ? done / list.length : 0;
  const h = new Date().getHours(), hello = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening', name = g.profile?.name;
  const [a, em, b] = headline(set, g, list), last14 = range(today, 14), d = g.days[today] || {};
  const day = [...g.event.filter((e) => e.date === pick), ...g.agenda(pick).filter((t) => t.time)].sort((x, y) => (x.time || '').localeCompare(y.time || ''));
  const cum = (f) => { let n = 0; return last14.map((k) => (n += f(g.days[k]) || 0)); };
  const week = weekOf(today), wkDone = week.reduce((n, k) => n + (g.days[k]?.done || 0), 0), trained = g.session.filter((s) => s.performed_on >= week[0]), planned = g.plan.filter((p) => !p.rest).length, slept = range(today, 7).map((k) => g.vitals[k]?.sleep).filter(Boolean), doneBy = STATS.map((s) => g.done.filter((l) => l.stat === s).length);
  const todayPlan = g.plan.filter((p) => p.day === weekday(today) && !p.rest).map((p) => g.routine.find((r) => r.id === p.routine)?.name).filter(Boolean), F = rpg ? 'xp' : 'done', U = rpg ? 'XP' : 'done';
  const cards = !rpg ? [
    [ListChecks, wkDone, 'Done this week', `${d.done || 0} of them today`, last14.map((k) => g.days[k]?.done || 0)],
    [Flame, g.streak, 'Day streak', g.streak ? 'Keep one thing done a day' : 'Finish one task to start', null, Math.min(1, g.streak / 30)],
    [Dumbbell, trained.length, 'Workouts this week', planned ? `${planned} planned` : 'Log one in Fitness', range(today, 14).map((k) => g.session.filter((s) => s.performed_on === k).reduce((n, s) => n + s.total_sets, 0)), null, true],
    [Moon, slept.length ? Math.round(slept.reduce((a, b) => a + b, 0) / slept.length * 10) / 10 : 0, 'Average sleep', slept.length ? 'hours, last 7 days' : 'Log it in the check-in', null, slept.length ? Math.min(1, slept.reduce((a, b) => a + b, 0) / slept.length / 8) : 0],
  ] : [
    [Flame, g.streak, w('streak'), g.streak ? 'Keep one thing done a day' : `Finish one ${w('task')} to start`, last14.map((k) => g.days[k]?.done || 0)],
    [Heart, g.hp, w('hp'), g.profile?.gentle ? 'Gentle mode is on' : g.hp > 70 ? 'In good shape' : 'Finish things to recover', null, g.hp / 100],
    [Coins, g.coins, w('coins'), `Spend in ${w('shop')}`, cum((x) => x?.xp), null, true],
    [Zap, g.energy, w('energy'), `of ${g.energyMax} left today`, null, g.energy / g.energyMax],
  ];
  const bills = g.bill.filter((b) => !b.auto).map((b) => ({ b, d: nextDue(b, today, g.isPaid) })).filter((x) => x.d && x.d <= addDays(today, 3)).sort((x, y) => x.d.localeCompare(y.d)), wd = weekday(today), nudge = (wd === 0 || wd === 1) && !g.review.some((r) => r.id === `review:${weekOf(addDays(today, -1))[0]}` && (r.good || r.change || r.focus));
  const proj = sorted(g.project).filter((p) => p.status === 'building' || p.status === 'live').map((p) => ({ p, s: projectStats(g, p, today) })), follow = proj.flatMap((x) => x.s.follow.map((c) => ({ c, p: x.p })));
  return <>
    <div class="title"><div><h1>{hello}{name ? `, ${name}` : ''}</h1><p>{parseKey(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div></div>
    {(bills.length > 0 || nudge || follow.length > 0) && <div class="nudges">{bills.length > 0 && <button type="button" onClick={() => edit('event', { ext: 'bill' })}><Receipt size={17} /><b>{bills[0].b.name}</b> {bills[0].d < today ? 'is overdue' : `is due ${relDay(bills[0].d, today).toLowerCase()}`}{bills.length > 1 && `, and ${bills.length - 1} more`}</button>}{follow.length > 0 && <button type="button" onClick={() => openProject(follow[0].p.id)}><Contact size={17} />Follow up with <b>{follow[0].c.name}</b>{follow.length > 1 && `, and ${follow.length - 1} more`}</button>}{nudge && <button type="button" onClick={() => go('review')}><CalendarCheck size={17} />Your week is ready to review</button>}</div>}
    <div class="dash">
      <Card class="heroCard accent" i={0}>
        {css === 'rpg' && <City />}{css === 'coast' && <CoastStrip />}{css === 'rpg' && <div class="corpid" aria-hidden="true"><EnmaMark /><b>ENMA CORPORATION</b><KanjiText t="全ての行いは記録される" /></div>}
        <div class="say">
          {rpg && <span class="plate">{css === 'coast' ? 'Marisol' : 'Juno'}</span>}{css === 'rpg' && <Barcode class="code" />}
          <p class="headline">{a}<i>{em}</i>{b}</p>
          <p class="subline">{!rpg ? (list.length ? `${done} of ${list.length} done.${todayPlan.length ? ` Training today: ${todayPlan.join(', ')}.` : ''}` : 'Add a task or two to get going.') : list.length ? `${done} of ${list.length} done. ${d.xp || 0} XP earned so far today.` : `Add a ${w('task')} or two and earn some XP.`}</p>
          <div class="facts">{rpg ? <span><b>{d.xp || 0}</b>XP today</span> : <span><b>{done}</b>done</span>}<span><b>{list.length - done}</b>to go</span><span><b>{g.streak}</b>{w('streak').toLowerCase()}</span></div>
          <div class="row"><Btn kind="white" onClick={() => go('tasks')}>View {w('tasks').toLowerCase()}<ArrowUpRight size={16} /></Btn><Btn kind="line" icon={Plus} onClick={() => edit('task')}>{w('newTask')}</Btn></div>
        </div>
        <div class="orbit"><Ring pct={pct} size={214} label={`${Math.round(pct * 100)}% of today done`}><b><Roll value={Math.round(pct * 100)} suffix="%" /></b><span>of today</span></Ring>
          {STATS.map((s, i) => { const I = STAT_ICON[s]; return <span key={s} class={cx('moon', d.stats?.[s] && 'lit')} style={{ '--a': `${i * 60 - 60}deg` }} title={rpg ? `${w(s)}: ${d.stats?.[s] || 0} XP today` : w(s)}><I size={15} /></span>; })}</div>
      </Card>
      <Card class="weekCard" i={1}>
        <div class="datehead"><strong>{pick.slice(8)}</strong><div><b>{fmt(pick, { weekday: 'long' })}</b><small>{fmt(pick, { month: 'long', year: 'numeric' })}</small></div><IconBtn icon={CalendarPlus} label="Add event" onClick={() => edit('event', { date: pick })} /></div>
        <div class="week">{weekOf(today).map((k) => <button type="button" key={k} aria-pressed={k === pick} class={cx(k === today && 'today')} aria-label={fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => setPick(k)}><small>{fmt(k, { weekday: 'narrow' })}</small><b>{+k.slice(8)}</b><i class={g.days[k]?.done ? 'dot' : ''} /></button>)}</div>
        <ul class="slots">{day.slice(0, 3).map((e) => <li key={e.id}><button type="button" onClick={() => edit(e.k, e)}><time>{e.time || 'All day'}</time><b>{e.title}</b></button></li>)}{!day.length && <li class="none">Nothing with a time on this day.</li>}{day.length > 3 && <li class="none">+{day.length - 3} more in {w('calendar')}</li>}</ul>
      </Card>
      {cards.map(([I, v, label, note, sp, m, hot], i) => <Card key={label} class={cx('stat', hot && 'accent')} i={i + 2}><span class="bubble"><I size={17} /></span><strong><Roll value={v} /></strong><b>{label}</b><small>{note}</small>{sp && <Spark data={sp} />}{m != null && <div class="track slim"><i style={{ width: `${m * 100}%` }} /></div>}</Card>)}
      <Card class="todayCard" i={6} title={w('today')} sub={list.length ? `${list.length - done} left` : null} action={<IconBtn icon={Plus} label={w('newTask')} onClick={() => edit('task')} />}>
        {list.length ? <ul class="tasks">{list.slice().sort((x, y) => !!x.log - !!y.log).slice(0, 7).map(({ t }) => <TaskRow key={t.id} task={t} date={today} />)}</ul> : <Empty icon={ListChecks} title={`No ${w('tasks').toLowerCase()} today`}><Btn kind="main" icon={Plus} onClick={() => edit('task')}>{w('newTask')}</Btn></Empty>}
        {list.length > 7 && <Btn kind="ghost" onClick={() => go('tasks')}>See all {list.length}</Btn>}
      </Card>
      <Card class="checkCard" i={7} title={w('checkin')}><CheckIn date={today} /></Card>
      <div class="quick" style={{ '--i': 8 }}>{[[Dumbbell, 'Start a workout', () => go('fitness')], [Wallet, 'Log spending', () => edit('money')], [Target, `New ${w('goal')}`, () => edit('goal')], rpg ? [Gift, `New ${w('reward')}`, () => edit('reward')] : [CalendarPlus, 'New event', () => edit('event')]].map(([I, t, f]) => <button type="button" key={t} onClick={f}><span class="bubble"><I size={17} /></span>{t}</button>)}</div>
      {proj.length > 0 && <Card class="bossMini" i={9} title={w('projects')} action={<Btn kind="ghost" onClick={() => go('projects')}>See all</Btn>}><div class="pmini">{proj.slice(0, 6).map(({ p, s }) => <button type="button" key={p.id} onClick={() => openProject(p.id)}><Tile p={p} size={40} /><span><b>{p.name}</b><small>{s.next ? `Next: ${s.next.t}` : 'Nothing lined up'}</small></span></button>)}</div></Card>}
      <Card class="chartCard" i={9} title={rpg ? 'XP earned' : 'Things done'} sub={`${range(today, span).reduce((n, k) => n + (g.days[k]?.[F] || 0), 0).toLocaleString()} in the last ${span} days`} action={<Seg label="Time range" value={span} onChange={setSpan} options={[[7, '7 days'], [30, '30 days'], [90, '90 days']]} />}><Bars data={xpSeries(g, today, span, F)} unit={U} empty={`Finish a ${w('task')} and it shows up here.`} /></Card>
      <Card class="mixCard" i={10} title={rpg ? 'Where it came from' : 'Where your time goes'} sub={rpg ? 'XP by area, all time' : 'Things done by area, all time'}><Donut label={rpg ? 'Total XP' : 'Total done'} total={rpg ? g.xp : g.done.length} parts={STATS.map((s, i) => ({ name: w(s), v: rpg ? g.stats[s] : doneBy[i], color: colorOf(s) }))} /></Card>
      {rpg ? <Card class="bossMini" i={11} title={g.boss ? g.boss.name : w('noboss')} sub={g.boss ? g.boss.line : 'Turn a bad habit into something you can beat.'}>{g.boss ? <div class="bm"><BossArt n={g.boss.art} hurt={g.boss.taken / g.boss.hp} coast={css === 'coast'} /><div><Meter kind="boss" value={g.boss.left} max={g.boss.hp} label={w('hp')} /><Btn onClick={() => go('boss')}>View {w('Boss').toLowerCase()}</Btn></div></div> : <Btn kind="main" onClick={() => edit('boss')}>{w('startBoss')}</Btn>}</Card>
        : g.goal.length > 0 && <Card class="bossMini" i={11} title="Goals" action={<Btn kind="ghost" onClick={() => go('goals')}>See all</Btn>}><div class="goalmini">{g.goal.slice().sort((x, y) => (x.due || '9').localeCompare(y.due || '9')).slice(0, 4).map((o) => { const st = o.steps || [], n = st.filter((x) => x.done).length; return <Meter key={o.id} kind="xp" value={n} max={st.length || 1} label={o.title} text={`${n} of ${st.length} steps`} />; })}</div></Card>}
    </div>
  </>;
}
