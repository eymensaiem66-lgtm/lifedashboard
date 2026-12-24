import { useState } from 'preact/hooks';
import { Plus, Wallet, Pencil, Trash2, ArrowDownLeft, ArrowUpRight, Check, PiggyBank, Receipt, Repeat, Undo2, CircleStop, Play } from 'lucide-preact';
import { useApp, Card, Btn, Empty, Menu, Seg, Meter, cx } from '../ui.jsx';
import { Bars } from '../charts.jsx';
import { fmt, relDay, parseKey, keyOf, addDays } from '../dates.js';
import { pref } from '../store.js';
import { nextDue, perMonth, dues, CYCLES } from '../bills.js';
import { Title } from './plan.jsx';

export function Money() {
  const { g, w, edit, today } = useApp(), [tab, setTab] = useState(() => pref.get('money-tab', 'all')), cur = g.profile?.currency || 'EUR', money = (n, d = 2) => n.toLocaleString(undefined, { style: 'currency', currency: cur, minimumFractionDigits: d, maximumFractionDigits: d });
  const A = { all: ['Add entry', 'money'], bills: ['Add a bill', 'bill'], pots: ['New savings goal', 'pot'] }[tab] || ['Add entry', 'money'], T = { bills: Bills, pots: Pots }[tab] || Overview;
  return <><Title sub={fmt(today, { month: 'long', year: 'numeric' })} action={<Btn kind="main" icon={Plus} onClick={() => edit(A[1])}>{A[0]}</Btn>}>{w('money')}</Title>
    <div class="filters"><Seg label="Money section" value={tab} onChange={(t) => { setTab(t); pref.set('money-tab', t); }} options={[['all', 'Overview'], ['bills', 'Bills'], ['pots', 'Savings']]} /></div><T money={money} cur={cur} /></>;
}
function Overview({ money, cur }) {
  const { g, act, edit, today } = useApp(); const m = today.slice(0, 7);
  const mine = g.money.filter((x) => x.date.slice(0, 7) === m), sum = (l, d) => l.filter((x) => x.dir === d).reduce((n, x) => n + x.amount, 0), inn = sum(mine, 'in'), out = sum(mine, 'out');
  const cats = Object.entries(mine.filter((x) => x.dir === 'out').reduce((o, x) => ({ ...o, [x.cat]: (o[x.cat] || 0) + x.amount }), {})).sort((a, b) => b[1] - a[1]);
  const now = parseKey(today), months = Array.from({ length: 6 }, (_, i) => keyOf(new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)).slice(0, 7)).map((k) => ({ key: k, v: Math.round(sum(g.money.filter((x) => x.date.slice(0, 7) === k), 'out')), label: fmt(k + '-01', { month: 'long', year: 'numeric' }), short: fmt(k + '-01', { month: 'short' }) }));
  return <>    <div class="trio"><Card i={0} class="stat"><span class="bubble"><ArrowDownLeft size={17} /></span><strong>{money(inn)}</strong><b>Received</b></Card><Card i={1} class="stat accent"><span class="bubble"><ArrowUpRight size={17} /></span><strong>{money(out)}</strong><b>Spent</b></Card><Card i={2} class="stat"><span class="bubble"><Wallet size={17} /></span><strong>{money(inn - out)}</strong><b>Left over</b></Card></div>
    <div class="two"><Card title="Spending by month"><Bars data={months} unit={cur} empty="Nothing logged yet." /></Card>
      <Card title="This month by category">{cats.length ? <ul class="cats">{cats.map(([c, n]) => <li key={c}><span>{c}</span><b>{money(n)}</b><div class="track slim"><i style={{ width: `${n / cats[0][1] * 100}%` }} /></div></li>)}</ul> : <Empty icon={Wallet} title="No spending this month" />}</Card></div>
    <Card title="Entries">{g.money.length ? <ul class="past">{g.money.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at).slice(0, 40).map((x) => <li key={x.id}><span>{x.dir === 'in' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span><b>{x.note || x.cat}</b><small>{relDay(x.date, today)}</small><em>{x.dir === 'in' ? '+' : '−'}{money(x.amount)}</em><Menu label="More for this entry" items={[[Pencil, 'Edit', () => edit('money', x)], [Trash2, 'Delete', () => act.remove({ ...x, title: x.note || x.cat })]]} /></li>)}</ul> : <Empty icon={Wallet} title="No entries yet" />}</Card></>;
}


function Bills({ money }) {
  const { g, act, edit, today } = useApp(), live = g.bill.filter((b) => !b.stopped || b.stopped >= today).map((b) => ({ ...b, next: nextDue(b, today, g.isPaid) })).sort((a, b) => (a.next || '9').localeCompare(b.next || '9')), ended = g.bill.filter((b) => !live.some((x) => x.id === b.id));
  const end = addDays(today, 30), soon = live.flatMap((b) => dues(b, addDays(today, -400), end, g.isPaid).filter((d) => !d.paid && (!b.auto || d.date > today)).map((d) => ({ b, d: d.date }))).sort((a, b) => a.d.localeCompare(b.d)), subs = live.filter((b) => b.sub === 'yes');
  const month = live.reduce((n, b) => n + perMonth(b), 0), item = (b) => g.bill.find((x) => x.id === b.id), last = (b) => g.paid.filter((p) => p.bill === b.id).sort((x, y) => y.due.localeCompare(x.due))[0];
  return <><div class="trio"><Card class="stat accent"><span class="bubble"><Receipt size={17} /></span><strong>{money(month)}</strong><b>A month, on average</b></Card><Card class="stat" i={1}><span class="bubble"><Wallet size={17} /></span><strong>{money(soon.reduce((n, x) => n + x.b.amount, 0))}</strong><b>Due in 30 days</b></Card><Card class="stat" i={2}><span class="bubble"><Repeat size={17} /></span><strong>{money(subs.reduce((n, b) => n + perMonth(b), 0) * 12, 0)}</strong><b>Subscriptions a year</b><small>{subs.length} running</small></Card></div>
    <div class="two"><Card title="Coming up">{soon.length ? <ul class="past">{soon.slice(0, 12).map(({ b, d }) => <li key={b.id + d} class={d < today ? 'fail' : ''}><b>{b.name}<small class={d < today ? 'warn' : ''}>{d < today ? `Overdue since ${fmt(d)}` : relDay(d, today)}{b.auto ? ', automatic' : ''}</small></b><em>{money(b.amount)}</em>{!b.auto && <Btn icon={Check} onClick={() => act.pay(item(b), d)}>Paid</Btn>}</li>)}</ul> : <Empty icon={Receipt} title="Nothing due in the next 30 days" />}</Card>
      <Card title="All bills" sub={live.length ? `${live.length} running` : null}>{live.length ? <ul class="past">{live.map((b) => <li key={b.id}><b>{b.name}<small>{CYCLES.find(([k]) => k === b.cycle)?.[1]}{b.next ? `, next ${fmt(b.next)}` : ', all paid'}</small></b><em>{money(b.amount)}</em><Menu label={`More for ${b.name}`} items={[[Pencil, 'Edit', () => edit('bill', item(b))], last(b) && !b.auto && [Undo2, 'Undo last payment', () => act.unpay(item(b), last(b).due)], [CircleStop, 'It’s cancelled', () => act.patch(b.id, { stopped: today })], [Trash2, 'Delete', () => act.remove(item(b))]]} /></li>)}</ul> : <Empty icon={Receipt} title="No bills yet"><p>Add rent, your phone and subscriptions, and get told the day before they’re due.</p><Btn kind="main" icon={Plus} onClick={() => edit('bill')}>Add a bill</Btn></Empty>}</Card></div>
    {ended.length > 0 && <Card title="Cancelled"><ul class="past">{ended.map((b) => <li key={b.id}><b>{b.name}</b><small>since {fmt(b.stopped)}</small><Menu label={`More for ${b.name}`} items={[[Play, 'Start again', () => act.patch(b.id, { stopped: null })], [Trash2, 'Delete', () => act.remove(b)]]} /></li>)}</ul></Card>}</>;
}
function Pots({ money }) {
  const { g, act, edit, today } = useApp(), of = (p) => g.save.filter((s) => s.pot === p.id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at), sum = (l) => l.reduce((n, s) => n + (s.dir === 'in' ? s.amount : -s.amount), 0);
  if (!g.pot.length) return <Card><Empty icon={PiggyBank} title="No savings goals yet"><Btn kind="main" icon={Plus} onClick={() => edit('pot')}>New savings goal</Btn></Empty></Card>;
  return <div class="goals">{g.pot.slice().sort((a, b) => a.at - b.at).map((p, i) => { const l = of(p), has = sum(l), left = Math.max(0, p.target - has), months = p.due ? Math.max(1, Math.ceil((parseKey(p.due) - parseKey(today)) / 26298e5)) : 0;
    return <Card key={p.id} i={i} title={p.name} class={cx(!left && 'complete')} action={<Menu label={`More for ${p.name}`} items={[[Pencil, 'Edit', () => edit('pot', p)], [Trash2, 'Delete', () => act.remove(p)]]} />}><strong class="potsum">{money(has)}</strong><Meter kind="xp" value={Math.max(0, has)} max={p.target} label={`of ${money(p.target, 0)}`} text={`${Math.max(0, Math.round(has / p.target * 100))}%`} />
      <p class="help">{!left ? 'You got there.' : p.due && p.due > today ? `${money(left / months)} a month gets you there by ${fmt(p.due, { day: 'numeric', month: 'short', year: 'numeric' })}.` : `${money(left)} to go.`}</p>{l.length > 0 && <ul class="kv">{l.slice(0, 4).map((s) => <li key={s.id}><button type="button" onClick={() => edit('save', s)}>{relDay(s.date, today)}</button><b>{s.dir === 'in' ? '+' : '−'}{money(s.amount)}</b></li>)}</ul>}<div class="row"><Btn icon={Plus} onClick={() => edit('save', { pot: p.id })}>Put money in</Btn></div></Card>; })}</div>;
}
