import { useState } from 'preact/hooks';
import { Plus, ArrowUpRight, Flame, Coins, Heart, Zap, ListChecks, HeartPulse, Gift, Wallet, Target, CalendarPlus } from 'lucide-preact';
import { useApp, Card, Btn, Seg, TaskRow, Empty, STAT_ICON, Meter, IconBtn, cx } from '../ui.jsx';
import { Roll, Ring, Spark, Bars, Donut, colorOf } from '../charts.jsx';
import { headline } from '../words.js';
import { STATS } from '../game.js';
import { range, weekOf, fmt, parseKey } from '../dates.js';
import { City, BossArt } from '../art.jsx';
import { CheckIn } from './life.jsx';

export const xpSeries = (g, today, n) => range(today, n).map((k) => ({ key: k, v: g.days[k]?.xp || 0, label: fmt(k, { weekday: 'short', day: 'numeric', month: 'short' }), short: n <= 7 ? fmt(k, { weekday: 'short' }) : fmt(k) }));

export function Dashboard() {
  const { g, w, today, family, act, edit, go, agendaToday } = useApp();
  const [span, setSpan] = useState(7), [pick, setPick] = useState(today);
  const list = agendaToday.map((t) => ({ t, log: g.logOf(t, today) })), done = list.filter((x) => x.log?.type === 'done').length, pct = list.length ? done / list.length : 0;
  const h = new Date().getHours(), hello = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening', name = g.profile?.name;
  const [a, em, b] = headline(family, g, list), last14 = range(today, 14), d = g.days[today] || {};
  const day = [...g.event.filter((e) => e.date === pick), ...g.agenda(pick).filter((t) => t.time)].sort((x, y) => (x.time || '').localeCompare(y.time || ''));
  const cum = (f) => { let n = 0; return last14.map((k) => (n += f(g.days[k]) || 0)); };
  const cards = [
    [Flame, g.streak, w('streak'), g.streak ? 'Keep one thing done a day' : `Finish one ${w('task')} to start`, last14.map((k) => g.days[k]?.done || 0)],
    [Heart, g.hp, w('hp'), g.profile?.gentle ? 'Gentle mode is on' : g.hp > 70 ? 'In good shape' : 'Finish things to recover', null, g.hp / 100],
    [Coins, g.coins, w('coins'), `Spend them in ${w('shop')}`, cum((x) => x?.xp), null, true],
    [Zap, g.energy, w('energy'), `of ${g.energyMax} left today`, null, g.energy / g.energyMax],
  ];
  return <>
    <div class="title"><div><h1>{hello}{name ? `, ${name}` : ''}</h1><p>{parseKey(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div></div>
    <div class="dash">
      <Card class="heroCard accent" i={0}>
        {family === 'rpg' && <City />}
        <div class="say">
          {family === 'rpg' && <span class="plate">Juno</span>}
          <p class="headline">{a}<i>{em}</i>{b}</p>
          <p class="subline">{list.length ? `${done} of ${list.length} done. ${d.xp || 0} XP earned so far today.` : `Add a ${w('task')} or two and earn some XP.`}</p>
          <div class="facts"><span><b>{d.xp || 0}</b>XP today</span><span><b>{list.length - done}</b>to go</span><span><b>{g.streak}</b>{w('streak').toLowerCase()}</span></div>
          <div class="row"><Btn kind="white" onClick={() => go('tasks')}>View {w('tasks').toLowerCase()}<ArrowUpRight size={16} /></Btn><Btn kind="line" icon={Plus} onClick={() => edit('task')}>{w('newTask')}</Btn></div>
        </div>
        <div class="orbit"><Ring pct={pct} size={214} label={`${Math.round(pct * 100)}% of today done`}><b><Roll value={pct * 100} suffix="%" /></b><span>of today</span></Ring>
          {STATS.map((s, i) => { const I = STAT_ICON[s]; return <span key={s} class={cx('moon', d.stats?.[s] && 'lit')} style={{ '--a': `${i * 60 - 60}deg` }} title={`${w(s)}: ${d.stats?.[s] || 0} XP today`}><I size={15} /></span>; })}</div>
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
      <div class="quick" style={{ '--i': 8 }}>{[[HeartPulse, 'Log a workout', () => edit('workout')], [Wallet, 'Log spending', () => edit('money')], [Target, `New ${w('goal')}`, () => edit('goal')], [Gift, `New ${w('reward')}`, () => edit('reward')]].map(([I, t, f]) => <button type="button" key={t} onClick={f}><span class="bubble"><I size={17} /></span>{t}</button>)}</div>
      <Card class="chartCard" i={9} title="XP earned" sub={`${range(today, span).reduce((n, k) => n + (g.days[k]?.xp || 0), 0).toLocaleString()} in the last ${span} days`} action={<Seg label="Time range" value={span} onChange={setSpan} options={[[7, '7 days'], [30, '30 days'], [90, '90 days']]} />}><Bars data={xpSeries(g, today, span)} unit="XP" empty={`Finish a ${w('task')} and it shows up here.`} /></Card>
      <Card class="mixCard" i={10} title="Where it came from" sub="XP by area, all time"><Donut label="Total XP" total={g.xp} parts={STATS.map((s) => ({ name: w(s), v: g.stats[s], color: colorOf(s) }))} /></Card>
      <Card class="bossMini" i={11} title={g.boss ? g.boss.name : w('noboss')} sub={g.boss ? g.boss.line : 'Turn a bad habit into something you can beat.'}>{g.boss ? <div class="bm"><BossArt n={g.boss.art} hurt={g.boss.taken / g.boss.hp} /><div><Meter kind="boss" value={g.boss.left} max={g.boss.hp} label={w('hp')} /><Btn onClick={() => go('boss')}>View {w('Boss').toLowerCase()}</Btn></div></div> : <Btn kind="main" onClick={() => edit('boss')}>{w('startBoss')}</Btn>}</Card>
    </div>
  </>;
}
