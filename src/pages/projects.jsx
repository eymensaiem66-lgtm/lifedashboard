import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Plus, X, Pencil, Trash2, AppWindow, Store, Users, BookOpen, Layers, Check, Flag, ListChecks, ArrowUpRight, ArrowDownLeft, Link as LinkI, Contact, ImagePlus, FolderKanban, Wallet, StickyNote, CornerDownRight, CalendarDays } from 'lucide-preact';
import { useApp, Card, Btn, IconBtn, Empty, Menu, TaskRow, Meter, Seg, cx } from '../ui.jsx';
import { fmt, relDay, addDays, parseKey } from '../dates.js';
import { projectStats, sorted, STATUS, TYPES, STAGES, tagOf, QUIET } from '../projects.js';
import { avatarFrom } from '../media.js';
import { Title } from './plan.jsx';

const TYPE_ICON = { app: AppWindow, business: Store, work: Users, study: BookOpen, other: Layers }, name = (l, k) => l.find(([x]) => x === k)?.[1] || '';
const paint = (p) => p.color ? { '--hc': p.color } : undefined;
export const Tile = ({ p, size = 46 }) => { const I = TYPE_ICON[p.type] || Layers; return <span class="ptile" style={{ width: `${size}px`, height: `${size}px`, ...paint(p) }}>{p.logo ? <img src={p.logo} alt="" /> : <I size={Math.round(size * .44)} />}</span>; };
const useMoney = () => { const { g } = useApp(), currency = g.profile?.currency || 'EUR'; return (n) => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
const ago = (k, today) => { const d = Math.round((parseKey(today) - parseKey(k)) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };

export function Projects() {
  const { g, w, today, edit, project, openProject } = useApp(), money = useMoney(), [show, setShow] = useState('on');
  const all = useMemo(() => sorted(g.project).map((p) => ({ p, s: projectStats(g, p, today) })), [g, today]), one = all.find((x) => x.p.id === project);
  if (one) return <Detail key={one.p.id} {...one} />;
  const shelf = (p) => p.status === 'paused' || p.status === 'done', list = all.filter(({ p }) => show === 'off' ? shelf(p) : !shelf(p)), off = all.filter(({ p }) => shelf(p)).length, add = <Btn kind="main" icon={Plus} onClick={() => edit('project')}>New {w('project')}</Btn>, quiet = all.filter((x) => x.s.quiet).length;
  return <><Title sub={all.length ? `${all.length - off} on the go${quiet ? `, ${quiet} gone quiet` : ''}` : null} action={all.length > 0 && add}>{w('projects')}</Title>
    {!all.length && <Card><Empty icon={FolderKanban} title={`No ${w('projects').toLowerCase()} yet`}><p>Apps you’re building, your business, a team you’re on. Each one gets its own tasks, milestones, notes and links.</p>{add}</Empty></Card>}
    {off > 0 && <div class="filters"><Seg label="Show" value={show} onChange={setShow} options={[['on', 'On the go'], ['off', `Shelved (${off})`]]} /></div>}
    <div class="goals plist">{list.map(({ p, s }, i) => <Card key={p.id} i={Math.min(i, 6)} class="pcard"><button type="button" class="popen" style={paint(p)} aria-label={`Open ${p.name}`} onClick={() => openProject(p.id)}>
      <span class="phead"><Tile p={p} /><span><b>{p.name}</b><small>{p.line || name(TYPES, p.type)}</small></span></span>
      <span class="pnext"><small>Next</small><b>{s.next ? s.next.t : 'Nothing lined up'}</b>{s.next?.date && <em class={s.next.date < today ? 'warn' : ''}>{s.next.date < today ? `Was due ${relDay(s.next.date, today).toLowerCase()}` : relDay(s.next.date, today)}</em>}</span>
      {s.of > 0 && <Meter kind="xp" value={s.n} max={s.of} label={s.unit === 'milestones' ? 'Milestones' : w('tasks')} text={`${s.n} of ${s.of}`} />}
      <span class="pfoot"><i class={`pstat st-${p.status}`}>{name(STATUS, p.status)}</i><span class={s.quiet ? 'warn' : ''}>{s.quiet ? 'Quiet, last touched ' : 'Touched '}{ago(s.touched, today)}</span>{p.biz === 'yes' && s.money.length > 0 && <span class="pmoney">{s.min - s.mout < 0 ? '−' : '+'}{money(Math.abs(s.min - s.mout))} this month</span>}</span>
    </button></Card>)}</div>
    {all.length > 0 && !list.length && <Card><Empty icon={FolderKanban} title={show === 'off' ? 'Nothing shelved' : 'Nothing on the go'} /></Card>}</>;
}

const Head = ({ icon: I, children }) => <span class="hico"><I size={17} />{children}</span>;
function Notes({ p }) {
  const { act } = useApp(), [v, setV] = useState(p.notes || ''), last = useRef(v), dirty = useRef(false), save = () => { if (dirty.current) { dirty.current = false; act.patch(p.id, { notes: last.current }); } };
  useEffect(() => { const t = setTimeout(save, 800); return () => clearTimeout(t); }, [v]); useEffect(() => { addEventListener('pagehide', save); return () => { removeEventListener('pagehide', save); save(); }; }, []);
  return <textarea class="pnotes" rows={6} maxLength={20000} aria-label={`Notes for ${p.name}`} placeholder="Ideas, decisions, things to remember" value={v} onInput={(e) => { last.current = e.currentTarget.value; dirty.current = true; setV(last.current); }} onBlur={save} />;
}
const goodUrl = (u) => { const s = /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`; try { const x = new URL(s); return ['http:', 'https:', 'mailto:'].includes(x.protocol) && (x.protocol === 'mailto:' || x.hostname.includes('.')) ? x.href : null; } catch { return null; } };

function Detail({ p, s }) {
  const { g, w, act, edit, today, toast, rpg, openProject } = useApp(), money = useMoney(), [t, setT] = useState(''), [when, setWhen] = useState('none'), [m, setM] = useState(''), [md, setMd] = useState(''), [url, setUrl] = useState(''), [all, setAll] = useState(false), [ms, setMs] = useState(false), file = useRef();
  const biz = p.biz === 'yes', finished = s.tasks.filter((x) => x.type === 'once' && g.logOf(x, today)), events = g.event.filter((e) => e.project === p.id && !e.ext && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)), raw = (id) => g.project.find((x) => x.id === id);
  const addTask = (e) => { e.preventDefault(); if (!t.trim()) return; act.put({ k: 'task', type: 'once', title: t.trim(), stat: 'craft', diff: 'medium', date: when === 'today' ? today : when === 'tomorrow' ? addDays(today, 1) : '', time: '', days: [], goal: '', notes: '', created: today, project: p.id }); setT(''); };
  const addMs = (e) => { e.preventDefault(); if (!m.trim()) return; act.patch(p.id, { steps: [...(raw(p.id).steps || []), { id: Date.now().toString(36), t: m.trim(), due: md || '', done: false }] }); setM(''); setMd(''); };
  const addLink = (e) => { e.preventDefault(); if (!url.trim()) return; const u = goodUrl(url.trim()); if (!u) return toast('That doesn’t look like a web address.'); act.patch(p.id, { links: [...(p.links || []), { id: Date.now().toString(36), u }] }); setUrl(''); };
  const host = (u) => { try { const x = new URL(u); return x.protocol === 'mailto:' ? x.pathname : (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '')); } catch { return u; } };
  const steps = s.steps.slice().sort((a, b) => !!a.done - !!b.done || (a.due || '9').localeCompare(b.due || '9')), shownMs = ms ? steps : steps.filter((x, i) => !x.done || i < 6);
  return <div class="pdetail" style={paint(p)}>
    <header class="dhead"><button type="button" class="round" aria-label={`Edit ${p.name}`} onClick={() => edit('project', p)}><Pencil size={18} /></button><h1><span>{p.name}</span></h1><button type="button" class="round" aria-label={`Back to all ${w('projects').toLowerCase()}`} onClick={() => openProject(null)}><X size={20} /></button></header>
    <section class="card tint ptop"><button type="button" class="plogo" aria-label={p.logo ? 'Change the logo' : 'Add a logo'} onClick={() => file.current.click()}><Tile p={p} size={72} /><i><ImagePlus size={14} /></i></button><input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (f) try { act.patch(p.id, { logo: await avatarFrom(f) }); } catch (x) { toast(x.message); } }} />
      <div class="pabout"><p>{p.line || name(TYPES, p.type)}</p><div class="pstatus" role="group" aria-label="Status">{STATUS.map(([k, l]) => <button type="button" key={k} aria-pressed={p.status === k} onClick={() => act.patch(p.id, { status: k })}>{l}</button>)}</div>{s.quiet && <p class="warn">You haven’t touched this in over {QUIET} days. Pause it, or add one small next step.</p>}</div>
      <div class="pbig"><small>Next step</small><b>{s.next ? s.next.t : 'Add one below'}</b>{s.of > 0 && <Meter kind="xp" value={s.n} max={s.of} label={s.unit === 'milestones' ? 'Milestones' : w('tasks')} text={`${s.n} of ${s.of}`} />}</div></section>
    <div class="two pcols"><div>
      <Card title={<Head icon={ListChecks}>{w('tasks')}</Head>} sub={s.open.length ? `${s.open.length} to do` : null} action={<Btn kind="ghost" onClick={() => edit('task', { project: p.id, date: '' })}>Full form</Btn>}>
        <form class="padd" onSubmit={addTask}><input value={t} maxLength={120} placeholder="What needs doing?" aria-label={`Add a ${w('task')} to ${p.name}`} onInput={(e) => setT(e.currentTarget.value)} /><select aria-label="When" value={when} onChange={(e) => setWhen(e.currentTarget.value)}><option value="none">No date</option><option value="today">Today</option><option value="tomorrow">Tomorrow</option></select><button class="btn soft" type="submit">Add</button></form>
        {s.open.length + s.habits.length > 0 && <ul class="tasks">{[...s.open, ...s.habits].map((x) => <TaskRow key={x.id} task={x} date={today} inProject />)}</ul>}
        {finished.length > 0 && <><Btn kind="ghost" onClick={() => setAll(!all)}>{all ? 'Hide finished' : `Show ${finished.length} finished`}</Btn>{all && <ul class="tasks">{finished.map((x) => <TaskRow key={x.id} task={x} date={g.logOf(x, today).date} inProject />)}</ul>}</>}
        {events.length > 0 && <ul class="slots pev">{events.slice(0, 5).map((e) => <li key={e.id}><button type="button" onClick={() => edit('event', e)}><time>{fmt(e.date)}</time><b>{e.title}{e.time && `, ${e.time}`}</b></button></li>)}</ul>}
        <p class="help">From anywhere: type “{t.trim() || 'email the printer'} #{tagOf(p) || 'name'}” in Quick add.</p></Card>
      {biz && <Card title={<Head icon={Contact}>People</Head>} sub="Customers, partners, anyone to follow up with" action={<IconBtn icon={Plus} label="Add a person" onClick={() => edit('client', { project: p.id })} />}>
        {s.clients.length ? <ul class="past people">{s.clients.map((c) => <li key={c.id} class={c.stage === 'past' ? 'dim' : ''}><b>{c.name}<small>{[name(STAGES, c.stage), c.reach].filter(Boolean).join(', ')}</small>{c.note && <small>{c.note}</small>}{c.next && c.stage !== 'past' && <small class={c.next <= today ? 'warn' : ''}>{c.next < today ? `Follow-up was due ${relDay(c.next, today).toLowerCase()}` : `Follow up ${relDay(c.next, today).toLowerCase()}`}</small>}</b>{c.next && c.next <= today && c.stage !== 'past' && <Btn icon={Check} onClick={() => act.followed(c)}>Did it</Btn>}<Menu label={`More for ${c.name}`} items={[[Pencil, 'Edit', () => edit('client', c)], [CalendarDays, 'Follow up in a week', () => act.patch(c.id, { next: addDays(today, 7) })], [Trash2, 'Delete', () => act.remove(c)]]} /></li>)}</ul> : <Empty icon={Contact} title="Nobody here yet"><Btn icon={Plus} onClick={() => edit('client', { project: p.id })}>Add a person</Btn></Empty>}</Card>}
    </div><div>
      <Card title={<Head icon={Flag}>Milestones</Head>} sub={rpg ? `Each one is 60 XP${g.boss ? ` and hits ${g.boss.name}` : ''}` : 'The big moments, like a launch or a first sale'}>
        {steps.length > 0 && <ul class="steps pms">{shownMs.map((x) => <li key={x.id}><label><input type="checkbox" checked={!!x.done} onChange={() => act.milestone(raw(p.id), x)} /><span>{x.t}</span></label>{x.due && !x.done && <small class={x.due < today ? 'warn' : ''}>{x.due < today ? `Was ${fmt(x.due)}` : fmt(x.due)}</small>}<IconBtn icon={X} label={`Remove ${x.t}`} onClick={() => act.dropMilestone(raw(p.id), x)} /></li>)}</ul>}
        {steps.length > shownMs.length && <Btn kind="ghost" onClick={() => setMs(true)}>Show {steps.length - shownMs.length} more finished</Btn>}
        <form class="padd" onSubmit={addMs}><input value={m} maxLength={140} placeholder="Add a milestone" aria-label={`Add a milestone to ${p.name}`} onInput={(e) => setM(e.currentTarget.value)} /><input type="date" aria-label="Milestone date (optional)" value={md} onInput={(e) => setMd(e.currentTarget.value)} /><button class="btn soft" type="submit">Add</button></form></Card>
      {biz && <Card title={<Head icon={Wallet}>Money</Head>} sub="Kept apart from your personal spending" action={<IconBtn icon={Plus} label="Add money" onClick={() => edit('money', { project: p.id, dir: 'in', cat: 'Sales' })} />}>
        <div class="pmon"><div><small>In this month</small><b>{money(s.min)}</b></div><div><small>Out this month</small><b>{money(s.mout)}</b></div><div class="hot"><small>Profit this month</small><b>{s.min - s.mout < 0 ? '−' : ''}{money(Math.abs(s.min - s.mout))}</b></div></div>
        {s.money.length > 0 && <><p class="help">All time: {s.in - s.out < 0 ? '−' : ''}{money(Math.abs(s.in - s.out))} from {money(s.in)} in and {money(s.out)} out.</p><ul class="past">{s.money.slice(0, 8).map((x) => <li key={x.id}><span>{x.dir === 'in' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span><b>{x.note || x.cat}<small>{x.note ? `${x.cat}, ` : ''}{relDay(x.date, today)}</small></b><em>{x.dir === 'in' ? '+' : '−'}{money(x.amount)}</em><Menu label={`More for ${x.note || x.cat}`} items={[[Pencil, 'Edit', () => edit('money', x)], [Trash2, 'Delete', () => act.remove({ ...x, title: x.note || x.cat })]]} /></li>)}</ul></>}
        <div class="row"><Btn icon={ArrowDownLeft} onClick={() => edit('money', { project: p.id, dir: 'in', cat: 'Sales' })}>Money in</Btn><Btn icon={ArrowUpRight} onClick={() => edit('money', { project: p.id, dir: 'out', cat: 'Ads' })}>Money out</Btn></div></Card>}
      <Card title={<Head icon={LinkI}>Links</Head>}>{p.links?.length > 0 && <ul class="plinks">{p.links.map((l) => <li key={l.id}><a href={goodUrl(l.u) || undefined} target="_blank" rel="noopener noreferrer"><CornerDownRight size={15} /><span>{host(l.u)}</span></a><IconBtn icon={X} label={`Remove ${host(l.u)}`} onClick={() => act.patch(p.id, { links: p.links.filter((x) => x.id !== l.id) })} /></li>)}</ul>}
        <form class="padd" onSubmit={addLink}><input value={url} maxLength={1000} inputMode="url" autocapitalize="off" placeholder="Repo, website, Instagram…" aria-label="Add a link" onInput={(e) => setUrl(e.currentTarget.value)} /><button class="btn soft" type="submit">Add</button></form></Card>
      <Card title={<Head icon={StickyNote}>Notes</Head>}><Notes p={p} /></Card>
    </div></div></div>;
}
