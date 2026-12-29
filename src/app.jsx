import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { LayoutDashboard, ListChecks, CalendarDays, Target, Swords, UserRound, Store as Shop, HeartPulse, Wallet, Settings as Cog, Plus, Search, PanelLeft, Ellipsis, Zap, Heart, Coins, X, Cloud, CloudOff, RefreshCw, Dumbbell, DoorOpen, CalendarCheck, Star, Grid3x3, FolderKanban } from 'lucide-preact';
import { Store, uid, pref } from './store.js';
import { readForge } from './fitness/import.js';
import { GROUPS as MUSCLES } from './fitness/library.js';
import { derive, outcome, workoutOutcome, logId, DIFF, STATS, BOSS_SIZE } from './game.js';
import { todayKey, parseKey } from './dates.js';
import { wordsFor, wordSet, cssOf, familyOf, THEMES } from './words.js';
import { parseLine } from './capture.js';
import { payment, autoDue, CYCLES } from './bills.js';
import { remindersBetween } from './reminders.js';
import { calendars } from './calendars.js';
import { CaptureBox } from './pages/capture.jsx';
import { Review } from './pages/review.jsx';
import { Money } from './pages/money.jsx';
import { Room, Tide, Logo, BOSSES, KanjiText, CoastSky } from './art.jsx';
import { startSync } from './sync.js';
import baked from './firebase-config.js';
import { media } from './media.js';
import { Ctx, cx, Editor, IconBtn, Btn, Avatar, Modal } from './ui.jsx';
import { Dashboard } from './pages/dashboard.jsx';
import { Tasks, Calendar, Goals } from './pages/plan.jsx';
import { Challenges, Hero, Rewards } from './pages/play.jsx';
import { Wellbeing, Settings } from './pages/life.jsx';
import { Fitness } from './pages/fitness.jsx';
import { Projects } from './pages/projects.jsx';
import { STATUS, TYPES, STAGES, BIZ_IN, BIZ_OUT, milestoneLog, milestoneOutcome } from './projects.js';
import { Habits } from './pages/habits.jsx';
import { PlusMenu } from './plus.jsx';
import { Welcome } from './pages/welcome.jsx';

const store = new Store(pref.get('scope', 'guest'));
const PREVIEW = __PREVIEW__;
const PAGES = [
  ['home', LayoutDashboard, Dashboard], ['tasks', ListChecks, Tasks], ['habits', Grid3x3, Habits], ['calendar', CalendarDays, Calendar], ['goals', Target, Goals], ['projects', FolderKanban, Projects], ['review', CalendarCheck, Review],
  ['boss', Swords, Challenges], ['hero', UserRound, Hero], ['shop', Shop, Rewards], ['fitness', Dumbbell, Fitness], ['logs', HeartPulse, Wellbeing], ['money', Wallet, Money], ['settings', Cog, Settings],
];
const GROUPS = [['Plan', ['home', 'tasks', 'habits', 'calendar', 'goals', 'projects', 'review']], ['Play', ['boss', 'hero', 'shop']], ['Life', ['fitness', 'logs', 'money']]];
const RPG_ONLY = ['boss', 'hero', 'shop']; // XP, rewards and everything built on them live on the RPG side only
const savedTheme = () => { const t = pref.get('theme', 'ember'); return THEMES.some((x) => x.id === t) ? t : t === 'neon' ? 'corp' : 'ember'; };
const pageFromHash = () => PAGES.find(([k]) => '#' + k === location.hash.replace('#system', '#settings'))?.[0] || 'home';

export function App() {
  const [, bump] = useState(0);
  useEffect(() => store.subscribe(() => bump((n) => n + 1)), []);
  const [today, setToday] = useState(todayKey);
  const [wanted, setPage] = useState(pageFromHash);
  const [theme, setThemeState] = useState(savedTheme);
  const [slim, setSlim] = useState(() => pref.get('slim', false));
  const [toasts, setToasts] = useState([]);
  const [editing, setEditing] = useState(null), [adding, setAdding] = useState(() => location.hash === '#add'), [plus, setPlus] = useState(null), [project, setProject] = useState(null);
  const [finding, setFinding] = useState(false), [more, setMore] = useState(false);
  const [cloudState, setCloudState] = useState({ status: 'off' });
  const [bg, setBg] = useState(null);
  const cloud = useRef(null), stopSync = useRef(null), main = useRef();
  const family = familyOf(theme), rpg = family === 'rpg', page = !rpg && RPG_ONLY.includes(wanted) ? 'home' : wanted, shown = (k) => rpg || !RPG_ONLY.includes(k), css = cssOf(theme), set = wordSet(theme), w = useMemo(() => wordsFor(set), [set]);
  const g = useMemo(() => derive(store.items, today), [store.items, today]);
  const gr = useRef(g); gr.current = g;

  const go = useCallback((p, id = null) => { setPage(p); setProject(id); setMore(false); try { history.replaceState(null, '', '#' + (p === 'settings' ? 'system' : p)); } catch { /* sandboxed */ } main.current?.scrollTo(0, 0); }, []);
  useEffect(() => { const f = () => { if (location.hash === '#add') setAdding(true); else setPage(pageFromHash()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const toast = useCallback((text, o = {}) => { const id = uid(); setToasts((t) => [...t.slice(-1), { id, text, ...o }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), o.big ? 5000 : 4200); }, []);
  const setTheme = useCallback((t) => { setThemeState(t); pref.set('theme', t); pref.set(familyOf(t) === 'glass' ? 'glass' : 'game', t); }, []);
  useEffect(() => { const r = document.documentElement; r.dataset.skin = theme; r.dataset.family = css; document.querySelector('meta[name=theme-color]')?.setAttribute('content', { ember: '#7d4b38', tide: '#0c6f86', corp: '#070405', coast: '#2b1142', noir: '#030303' }[theme]); }, [theme]);
  const loadBg = useCallback(async () => { const b = await media.get('bg:' + theme) || (theme === 'corp' ? await media.get('bg:neon') : null); setBg((old) => { if (old) URL.revokeObjectURL(old); return b ? URL.createObjectURL(b) : null; }); }, [theme]);
  useEffect(() => { loadBg(); }, [loadBg]);

  // Clock: roll over at midnight and send reminders. On PC this keeps running in the tray.
  useEffect(() => {
    let last = Math.max(pref.get('ticked', 0), Date.now() - 30 * 60000); // catch up on up to half an hour
    const tick = () => {
      const now = Date.now(), t = todayKey(); setToday(t);
      if (pref.get('remind', false)) for (const r of remindersBetween(gr.current, t, last, now)) {
        const text = [r.title, r.body].filter(Boolean).join(', '); toast(text);
        try { const n = new Notification(r.title, { body: r.body, tag: r.key }); n.onclick = () => { window.acrion?.show?.(); window.focus(); go(r.page); n.close(); }; } catch { /* not allowed here */ }
      }
      last = now; pref.set('ticked', now);
    };
    const i = setInterval(tick, 15000); addEventListener('focus', tick); return () => { clearInterval(i); removeEventListener('focus', tick); };
  }, []);
  // Bills paid automatically become spending on their due date
  useEffect(() => { const l = autoDue(g.bill, today, g.isPaid).slice(0, 60).flatMap(([b, d]) => payment(b, d, parseKey(d).getTime() + 432e5)); if (l.length) store.put(...l); }, [g.bill.map((b) => b.u).join(), today]);
  // Outside calendars, and lines typed into the PC quick-add window
  useEffect(() => calendars.start(store), []);
  const latest = useRef(); useEffect(() => window.acrion?.onCapture?.((text) => { const p = parseLine(text, todayKey(), gr.current.project); if (p) latest.current.capture(p); }), []);

  // Cheer for level-ups and finished challenges
  const seen = useRef(null);
  useEffect(() => {
    const beaten = g.bosses.filter((b) => b.beaten).length, was = seen.current;
    if (rpg && was && was.scope === store.scope && was.live) {
      if (g.level > was.level) toast(`${w('levelUp')}! You’re now level ${g.level}.`, { big: true });
      if (beaten > was.beaten) { const b = g.bosses.filter((x) => x.beaten).sort((a, c) => c.beatenAt - a.beatenAt)[0]; toast(`${b.name}: ${w('beaten').toLowerCase()}! +${b.coins} ${w('coins').toLowerCase()}`, { big: true }); }
      if (g.knockouts > was.knockouts) toast(`${w('hp')} hit zero. You’re back to full, but it cost 20 ${w('coins').toLowerCase()}.`, { big: true });
    }
    seen.current = { level: g.level, beaten, knockouts: g.knockouts, scope: store.scope, live: true };
  }, [g]);
  useEffect(() => { if (store.saveFailed) toast('This device could not save your last change. Export a backup from Settings.'); }, [store.saveFailed]);

  // Cloud
  const config = PREVIEW ? null : baked || pref.get('firebase');
  const boot = useCallback(async () => {
    const cfg = baked || pref.get('firebase'); if (PREVIEW || !cfg || cloud.current) return;
    setCloudState({ status: 'connecting' });
    try {
      const { connect } = await import('./cloud.js');
      cloud.current = connect(cfg, (user) => {
        stopSync.current?.(); stopSync.current = null; seen.current = null;
        if (user) {
          store.open(user.uid); pref.set('scope', user.uid);
          const who = { name: user.displayName, email: user.email };
          stopSync.current = startSync(store, cloud.current.backend(user.uid), (status, message) => setCloudState({ status, message, user: who }));
        } else { if (store.scope !== 'guest') { store.open('guest'); pref.set('scope', 'guest'); } setCloudState({ status: 'out' }); }
      });
    } catch (e) { setCloudState({ status: 'error', message: e.message }); }
  }, []);
  useEffect(() => { boot(); return () => stopSync.current?.(); }, []);
  const signIn = async () => { try { await cloud.current.signIn(); } catch (e) { const c = e.code || ''; if (!/popup-closed|cancelled/.test(c)) toast(c === 'auth/unauthorized-domain' ? 'Add this site’s address to Authorized domains in Firebase, then try again.' : c === 'auth/operation-not-allowed' ? 'Turn on Google as a sign-in method in Firebase first.' : `Sign-in didn’t work: ${e.message}`); } };
  const signOut = async () => { const s = store.scope, clean = !store.dirty.size; await cloud.current.signOut(); if (clean) store.forget(s); toast(clean ? 'Signed out. Your data is safe in your account.' : 'Signed out. Some changes hadn’t synced, so they’re kept on this device until you sign back in.'); };

  // Everything the pages can do
  const act = useMemo(() => ({
    put: (o) => store.put({ id: uid(), at: Date.now(), ...o }), patch: (id, f) => store.patch(id, f),
    toggle(t, date) {
      const g = gr.current, l = g.logOf(t, date);
      if (l) { store.del(l.id); return; }
      const o = outcome(g, t, date, 'done'); store.put(o);
      toast(rpg ? `${w('toastDone')}: +${o.xp} XP, +${o.coins} ${w('coins').toLowerCase()}${o.tired ? `. Low ${w('energy').toLowerCase()}, so half XP` : ''}` : `Done: ${t.title}`, { undo: () => store.del(o.id) });
    },
    fail(t, date) { const o = outcome(gr.current, t, date, 'fail'); store.put(o); toast(`${w('toastFail')}${!rpg || gr.current.profile?.gentle ? '' : `: −${o.hurt} ${w('hp').toLowerCase()}`}`, { undo: () => store.del(o.id) }); },
    remove(o) { store.del(o.id); toast(`Deleted “${o.title || o.name || 'entry'}”`, { undo: () => store.put(o) }); },
    removeProject(p) { // its tasks go back to the normal list; its money and people go with it
      const g = gr.current, own = [p, ...g.biz.filter((x) => x.project === p.id), ...g.client.filter((x) => x.project === p.id)], linked = [...g.task, ...g.event.filter((e) => !e.ext)].filter((x) => x.project === p.id);
      own.forEach((x) => store.del(x.id)); if (linked.length) store.put(...linked.map((x) => ({ ...x, project: '', date: x.date || today })));
      setProject(null); toast(`Deleted “${p.name}”`, { undo: () => store.put(...own, ...linked) });
    },
    milestone(p, m) {
      const on = !m.done, id = milestoneLog(p, m); store.patch(p.id, { steps: p.steps.map((x) => x.id === m.id ? { ...x, done: on } : x) });
      if (!on) { if (store.items[id] && !store.items[id].d) store.del(id); return; }
      const o = milestoneOutcome(gr.current, p, m, todayKey()); store.put(o); toast(rpg ? `${m.t}: +${o.xp} XP, +${o.coins} ${w('coins').toLowerCase()}` : `Milestone reached: ${m.t}`, { big: true });
    },
    dropMilestone(p, m) { store.patch(p.id, { steps: p.steps.filter((x) => x.id !== m.id) }); toast(`Removed “${m.t}”`, { undo: () => store.patch(p.id, { steps: p.steps }) }); },
    followed(c) { store.patch(c.id, { next: '', last: todayKey() }); toast(`Followed up with ${c.name}`, { undo: () => store.patch(c.id, { next: c.next, last: c.last || '' }) }); },
    buy(r) { const b = { id: uid(), k: 'buy', at: Date.now(), name: r.name, cost: r.cost, reward: r.id }; store.put(b); toast(`Enjoy: ${r.name}`, { undo: () => store.del(b.id) }); },
    finishWorkout(s, undone) {
      const id = uid(), o = workoutOutcome(gr.current, { ...s, id }), left = undone ? ` ${undone} unticked ${undone === 1 ? 'set was' : 'sets were'} left out.` : '';
      store.put({ ...s, id, k: 'session', at: Date.now() }, o);
      toast(`${s.title} saved.${rpg ? ` +${o.xp} XP, +${o.coins} ${w('coins').toLowerCase()}.` : ''}${left}`, { big: true });
    },
    removeSession(s) { const l = store.items[`log:session:${s.id}`]; store.del(s.id); if (l && !l.d) store.del(l.id); toast(`Deleted “${s.title}”`, { undo: () => store.put(...[s, l && !l.d ? l : null].filter(Boolean)) }); },
    importForge(text) {
      try {
        const { items, moods, count, skipped } = readForge(text), fresh = items.filter((i) => !store.items[i.id]);
        for (const [date, m] of Object.entries(moods)) { const o = store.items['vital:' + date]; if (!o || o.d || (o.mood == null && !o.note)) fresh.push({ ...(o && !o.d ? o : {}), id: 'vital:' + date, k: 'vital', date, d: undefined, mood: m.mood, note: o?.note || m.note || undefined }); }
        if (fresh.length) store.put(...fresh);
        toast(fresh.length ? `Imported from Forge: ${count.workouts} workouts, ${count.routines} routines, ${count.body} measurements.${skipped ? ` ${skipped} had no date and were skipped.` : ''}` : 'Everything in that file is already here.', { big: true });
      } catch (e) { toast(e instanceof SyntaxError ? 'That file couldn’t be read. Choose the JSON file from Forge.' : e.message); }
    },
    profile: (f) => store.put({ ...(store.items.profile || {}), id: 'profile', k: 'profile', d: undefined, ...f }),
    vital(date, f) { const id = 'vital:' + date, o = store.items[id]; store.put({ ...(o && !o.d ? o : {}), id, k: 'vital', date, d: undefined, ...f }); },
    capture(p) {
      const v = p.value, id = uid(), at = Date.now(), undo = { undo: () => store.del(id) };
      if (p.kind === 'sleep') { this.vital(v.date, { sleep: v.sleep }); return toast(`Sleep saved: ${v.sleep} hours`); }
      if (p.kind === 'note') { const o = store.items['vital:' + v.date]; this.vital(v.date, { note: [o && !o.d ? o.note : '', v.note].filter(Boolean).join('\n') }); return toast('Added to your journal'); }
      store.put({ id, k: p.kind, at, ...(p.kind === 'task' ? { goal: '', notes: '', created: todayKey() } : {}), ...v }); toast(`Added: ${v.title || v.what || v.note || v.cat}`, undo);
    },
    pay(b, due) { const l = payment(b, due, Date.now()); store.put(...l); toast(`${b.name} marked as paid`, { undo: () => l.forEach((x) => store.del(x.id)) }); },
    unpay(b, due) { payment(b, due, 0).forEach((x) => store.del(x.id)); },
    export: () => store.export(), import: (t) => store.import(t),
    setFirebase(c) { pref.set('firebase', c); if (cloud.current || !c) location.reload(); else boot(); },
  }), [w, rpg, today]);
  latest.current = act;
  const edit = useCallback((kind, value = {}) => { if (value.ext === 'bill') { pref.set('money-tab', 'bills'); go('money'); } else if (value.ext === 'project') go('projects', value.project); else if (value.ext) toast(`${value.title}${value.where ? `, ${value.where}` : ''}. This comes from ${value.ext}, so change it there.`); else setEditing({ kind, value }); }, []);

  useEffect(() => {
    const f = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFinding(true); }
      else if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !document.querySelector('.veil')) { e.preventDefault(); setAdding(true); }
    }; addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);

  const app = { project, openProject: (id) => go('projects', id), rpg, css, set, g, w, today, page, go, theme, family, setTheme, act, edit, toast, cloud: cloudState, config, PREVIEW, signIn, signOut, loadBg, bg, find: () => setFinding(true), agendaToday: g.agenda(today) };
  const [, , Page] = PAGES.find(([k]) => k === page);
  const icon = (k) => PAGES.find(([p]) => p === k)[1];
  const navBtn = (k, I = icon(k)) => <button type="button" key={k} class="nav" aria-current={page === k ? 'page' : undefined} title={slim ? w(k) : undefined} onClick={() => go(k)}><I size={18} /><span>{w(k)}</span>{k === 'tasks' && app.agendaToday.some((t) => !g.logOf(t, today)) && <em>{app.agendaToday.filter((t) => !g.logOf(t, today)).length}</em>}</button>;
  const C = cloudState.status === 'error' || cloudState.status === 'offline' ? CloudOff : cloudState.status === 'saving' || cloudState.status === 'connecting' ? RefreshCw : Cloud;

  return <Ctx.Provider value={app}>
    <div class="backdrop" aria-hidden="true">{bg ? <img src={bg} alt="" /> : theme === 'ember' ? <Room /> : theme === 'tide' ? <Tide /> : theme === 'noir' ? <div class="noirbg" /> : theme === 'coast' ? <CoastSky /> : <div class="corpbg"><KanjiText t="閻魔" down class="bigjp" /></div>}</div>
    <div class={cx('shell', slim && 'slim')}>
      <aside class="side">
        <div class="brand"><Logo /><b>ACRION OS</b><IconBtn icon={PanelLeft} label={slim ? 'Expand menu' : 'Collapse menu'} onClick={() => { setSlim(!slim); pref.set('slim', !slim); }} /></div>
        {css === 'noir' && <button type="button" class="plusbtn" aria-label="Add something" aria-haspopup="menu" aria-expanded={!!plus} onClick={(e) => setPlus(e.currentTarget)}><Plus size={22} /><span>Add</span></button>}
        <nav aria-label="Main">{GROUPS.map(([t, all]) => [t, all.filter(shown)]).filter(([, ks]) => ks.length).map(([t, ks]) => <div key={t}><h3>{t}</h3>{ks.map((k) => navBtn(k))}</div>)}</nav>
        <span class="grow" /><button type="button" class="nav swap" title={rpg ? 'Leave RPG mode' : 'RPG mode'} onClick={() => setTheme(rpg ? pref.get('glass', 'ember') : pref.get('game', 'corp'))}>{rpg ? <DoorOpen size={18} /> : <Swords size={18} />}<span>{rpg ? 'Leave RPG mode' : 'RPG mode'}</span></button>{navBtn('settings')}
        <button type="button" class="me" onClick={() => go(rpg ? 'hero' : 'settings')} aria-label={rpg ? w('hero') : 'Your profile'}><Avatar size={36} /><span><b>{g.profile?.name || 'You'}</b><small>{rpg ? `${w('level')} ${g.level}, ${g.into}/${g.need} XP` : `${g.streak} day streak`}</small></span></button>
      </aside>
      <main ref={main} id="main">
        <div class="top">
          <button type="button" class="find" onClick={() => setFinding(true)}><Search size={16} /><span>Search or jump to…</span><kbd>Ctrl K</kbd></button>
          {rpg && <div class="vitals"><span title={w('hp')}><Heart size={15} />{g.hp}<span class="sr">{w('hp')}</span></span><span title={w('energy')}><Zap size={15} />{g.energy}<span class="sr">{w('energy')}</span></span><span title={w('coins')}><Coins size={15} />{css === 'coast' && '$'}{g.coins.toLocaleString()}<span class="sr">{w('coins')}</span></span>{css === 'coast' && <span class="heat" title="Heat: overdue and blown jobs" role="img" aria-label={`Heat ${g.heat} of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} class={n <= g.heat ? 'on' : ''} />)}</span>}</div>}
          {cloudState.user && <button type="button" class={cx('cloud', cloudState.status)} onClick={() => go('settings')} title={cloudState.message || cloudState.status} aria-label={`Sync: ${cloudState.status}`}><C size={16} /></button>}
          <Btn kind="main add" icon={Plus} onClick={() => setAdding(true)}>Quick add</Btn>
        </div>
        <div class="page" key={page + theme + (page === 'projects' ? project || '' : '')}><Page /></div>
      </main>
      <div class="tabbar" role="navigation" aria-label="Main">{['home', 'tasks'].map((k) => navBtn(k))}<button type="button" class="fab" aria-label="Quick add" onClick={(e) => css === 'noir' ? setPlus(e.currentTarget) : setAdding(true)}><Plus size={24} /></button>{navBtn(rpg ? 'hero' : 'fitness')}<button type="button" class="nav" aria-current={!['home', 'tasks', rpg ? 'hero' : 'fitness'].includes(page) ? 'page' : undefined} onClick={() => setMore(true)}><Ellipsis size={18} /><span>More</span></button></div>
    </div>
    {more && <Modal title="Go to" onClose={() => setMore(false)}><div class="moregrid">{PAGES.filter(([k]) => shown(k) && !['home', 'tasks', rpg ? 'hero' : 'fitness'].includes(k)).map(([k, I]) => <button type="button" key={k} onClick={() => go(k)}><I size={22} />{w(k)}</button>)}<button type="button" onClick={() => { setMore(false); setTheme(rpg ? pref.get('glass', 'ember') : pref.get('game', 'corp')); }}>{rpg ? <DoorOpen size={22} /> : <Swords size={22} />}{rpg ? 'Leave RPG' : 'RPG mode'}</button></div></Modal>}
    {plus && <PlusMenu from={plus} w={w} edit={edit} quick={() => setAdding(true)} onClose={() => setPlus(null)} />}
    {finding && <Finder onClose={() => setFinding(false)} app={app} />}
    {adding && <Modal title="Quick add" onClose={() => { setAdding(false); if (location.hash === '#add') go(page); }}><CaptureBox today={today} w={w} projects={g.project} onSave={(p) => { setAdding(false); act.capture(p); }}>{(p) => <div class="row capmore"><Btn kind="ghost" onClick={() => { setAdding(false); const K = p && ['task', 'event', 'money', 'workout'].includes(p.kind) ? p.kind : 'task'; edit(K, p?.kind === K ? p.value : {}); }}>Use the full form</Btn></div>}</CaptureBox></Modal>}
    {editing && <Edit {...editing} app={app} onClose={() => setEditing(null)} />}
    {!g.profile && cloudState.status !== 'connecting' && <Welcome />}
    <div class="toasts" role="status">{toasts.map((t) => <div key={t.id} class={cx('toast', t.big && 'big')}><span>{t.text}</span>{t.undo && <button type="button" onClick={() => { t.undo(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}>Undo</button>}<IconBtn icon={X} label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} /></div>)}</div>
    {css === 'rpg' && <div class="grain" aria-hidden="true" />}<div class="iris" aria-hidden="true" />
  </Ctx.Provider>;
}

function Finder({ onClose, app }) {
  const [q, setQ] = useState(''), [at, setAt] = useState(0); const { g, w, go, edit } = app, s = q.trim().toLowerCase();
  const list = [
    ...PAGES.filter(([k]) => app.rpg || !RPG_ONLY.includes(k)).map(([k, I]) => ({ t: w(k), sub: 'Page', I, f: () => go(k), alt: k })), { t: w('newTask'), sub: 'Create', I: Plus, f: () => edit('task') },
    ...THEMES.map((t) => ({ t: `Theme: ${t.name}`, sub: 'Look', I: Cog, f: () => app.setTheme(t.id) })),
    ...(s ? [...g.task.map((t) => ({ t: t.title, sub: t.type === 'habit' ? w('habit') : w('Task'), I: ListChecks, f: () => edit('task', t) })), ...g.goal.map((t) => ({ t: t.title, sub: w('goals'), I: Target, f: () => go('goals') })), ...g.project.map((t) => ({ t: t.name, sub: w('projects'), I: FolderKanban, f: () => go('projects', t.id) })), ...(app.rpg ? g.reward : []).map((t) => ({ t: t.name, sub: w('shop'), I: Shop, f: () => go('shop') })), ...g.event.filter((t) => t.date >= app.today).map((t) => ({ t: t.title, sub: t.date, I: CalendarDays, f: () => edit('event', t) }))] : []),
  ].filter((x) => !s || (x.t + ' ' + (x.alt || '')).toLowerCase().includes(s)).slice(0, 9);
  const run = (x) => { onClose(); x?.f(); };
  return <Modal title="Search" onClose={onClose}><input class="finder" data-first placeholder="Type a page, task or goal" aria-label="Search" value={q} onInput={(e) => { setQ(e.currentTarget.value); setAt(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt(Math.min(list.length - 1, at + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt(Math.max(0, at - 1)); } if (e.key === 'Enter') run(list[at]); }} />
    <div class="found">{list.map((x, i) => <button type="button" key={x.t + i} class={i === at ? 'on' : ''} onPointerEnter={() => setAt(i)} onClick={() => run(x)}><x.I size={17} /><b>{x.t}</b><small>{x.sub}</small></button>)}{!list.length && <p class="nodata2">Nothing matches “{q}”.</p>}</div></Modal>;
}

function Edit({ kind, value, app, onClose }) {
  const { g, w, act, today } = app, old = value.id ? value : null;
  const name = (n) => old ? `Edit ${n}` : `New ${n}`;
  const P = { key: 'project', label: `Part of a ${w('project')}`, type: 'select', half: true, options: [['', 'None'], ...g.project.map((x) => [x.id, x.name])], show: () => g.project.length > 0 }, inBiz = kind === 'money' && !!value.project;
  const S = {
    task: () => ({ n: value.type === 'habit' ? w('habit').toLowerCase() : w('task'), init: { type: 'once', diff: 'medium', stat: 'mind', date: today, time: '', days: [], goal: '', notes: '', title: '', color: '', target: '', created: today }, fields: [
      { key: 'title', label: 'Name', required: true, hint: 'e.g. 20 minute walk' },
      ...(old ? [] : [{ key: 'type', label: 'Type', type: 'choice', options: [['once', w('once')], ['habit', w('habit') + ' (repeats)']] }]),
      { key: 'date', label: 'Date', type: 'date', required: (v) => !v.project, half: true, show: (v) => v.type === 'once' }, { key: 'days', label: 'Repeats on', type: 'days', show: (v) => v.type === 'habit', help: 'Leave empty for every day.' }, { key: 'time', label: 'Time (optional)', type: 'time', half: true },
      { key: 'diff', label: app.rpg ? 'Difficulty' : 'Effort', type: 'choice', options: Object.entries(DIFF).map(([k, d]) => [k, app.rpg ? `${d.label}, ${d.xp} XP` : d.label]) },
      { key: 'stat', label: 'Builds', type: 'select', half: true, options: STATS.map((s) => [s, w(s)]) }, { key: 'goal', label: `Part of a ${w('goal')}`, type: 'select', half: true, options: [['', 'None'], ...g.goal.map((x) => [x.id, x.title])] }, P,
      { key: 'color', label: 'Colour', type: 'color', show: (v) => v.type === 'habit' }, { key: 'target', label: 'Goal in total (optional)', type: 'number', min: 1, max: 100000, half: true, hint: 'e.g. 100', show: (v) => v.type === 'habit' }, { key: 'created', label: 'Started on', type: 'date', required: true, half: true, show: (v) => v.type === 'habit' },
      { key: 'notes', label: 'Notes', type: 'area' }], extra: { k: 'task' } }),
    goal: () => ({ n: w('goal'), init: { title: '', why: '', due: '', steps: [] }, fields: [{ key: 'title', label: 'Name', required: true, hint: 'e.g. Run a 10K' }, { key: 'why', label: 'Why it matters', type: 'area' }, { key: 'due', label: 'Target date (optional)', type: 'date' }], extra: { k: 'goal' } }),
    event: () => ({ n: 'event', init: { title: '', date: today, time: '' }, fields: [{ key: 'title', label: 'Name', required: true }, { key: 'date', label: 'Date', type: 'date', required: true, half: true }, { key: 'time', label: 'Time (optional)', type: 'time', half: true }, P], extra: { k: 'event' } }),
    reward: () => ({ n: w('reward'), init: { name: '', cost: 50 }, fields: [{ key: 'name', label: 'Name', required: true, hint: 'e.g. Takeaway night' }, { key: 'cost', label: `Price in ${w('coins').toLowerCase()}`, type: 'number', required: true, min: 1, max: 100000, help: `A medium ${w('task')} earns ${DIFF.medium.coins}.` }], extra: { k: 'reward' } }),
    boss: () => ({ n: w('Boss').toLowerCase(), init: { art: '0', name: '', size: 'small' }, fields: [{ key: 'art', label: 'What are you up against?', type: 'select', options: BOSSES.map((b, i) => [String(i), b.name]) }, { key: 'name', label: 'Your own name for it (optional)' }, { key: 'size', label: 'Size', type: 'choice', options: Object.entries(BOSS_SIZE).map(([k, b]) => [k, `${k[0].toUpperCase() + k.slice(1)}, ${b.hp} XP`]), help: 'All XP you earn counts towards it. Bigger ones pay more.' }], extra: { k: 'boss' } }),
    money: () => ({ n: 'entry', init: { dir: 'out', amount: '', cat: 'Food', note: '', date: today }, fields: [{ key: 'dir', label: 'Type', type: 'choice', options: [['out', 'Spent'], ['in', 'Received']] }, { key: 'amount', label: 'Amount', type: 'number', required: true, min: 0.01, max: 1e8, half: true }, { key: 'date', label: 'Date', type: 'date', required: true, half: true }, { key: 'cat', label: 'Category', type: 'select', half: true, options: (inBiz ? [...new Set([...BIZ_IN, ...BIZ_OUT])] : ['Food', 'Home', 'Transport', 'Fun', 'Health', 'Study', 'Shopping', 'Pay', 'Gift', 'Other']).map((x) => [x, x]) }, { key: 'note', label: 'Note', half: true }], extra: { k: 'money' } }),
    bill: () => ({ n: 'bill', init: { name: '', amount: '', cycle: 'monthly', first: today, cat: 'Home', sub: 'no', autopay: 'no' }, fields: [{ key: 'name', label: 'Name', required: true, hint: 'e.g. Rent, Spotify' }, { key: 'amount', label: 'Amount', type: 'number', required: true, min: 0.01, max: 1e7, half: true }, { key: 'cycle', label: 'How often', type: 'select', half: true, options: CYCLES }, { key: 'first', label: old ? 'First due date' : 'Next due date', type: 'date', required: true, half: true }, { key: 'cat', label: 'Category', type: 'select', half: true, options: ['Home', 'Food', 'Transport', 'Fun', 'Health', 'Study', 'Shopping', 'Other'].map((x) => [x, x]) }, { key: 'sub', label: 'Is it a subscription?', type: 'choice', options: [['no', 'No, a bill'], ['yes', 'Yes']] }, { key: 'autopay', label: 'How is it paid?', type: 'choice', options: [['no', 'I pay it myself'], ['yes', 'Direct debit or card']], help: 'Automatic ones are logged as spending on the due date.' }], extra: { k: 'bill' } }),
    pot: () => ({ n: 'savings goal', init: { name: '', target: '', due: '' }, fields: [{ key: 'name', label: 'Name', required: true, hint: 'e.g. Holiday' }, { key: 'target', label: 'Target amount', type: 'number', required: true, min: 1, max: 1e8, half: true }, { key: 'due', label: 'Target date (optional)', type: 'date', half: true }], extra: { k: 'pot' } }),
    save: () => ({ n: 'amount', init: { dir: 'in', amount: '', date: today }, fields: [{ key: 'dir', label: 'Type', type: 'choice', options: [['in', 'Put in'], ['out', 'Take out']] }, { key: 'amount', label: 'Amount', type: 'number', required: true, min: 0.01, max: 1e8, half: true }, { key: 'date', label: 'Date', type: 'date', required: true, half: true }], extra: { k: 'save' } }),
    project: () => ({ n: w('project'), init: { name: '', line: '', type: 'app', status: 'building', biz: 'no', color: '', steps: [], links: [], notes: '' }, fields: [{ key: 'name', label: 'Name', required: true }, { key: 'line', label: 'What is it, in a line?', hint: 'e.g. A clothing brand' }, { key: 'type', label: 'Type', type: 'select', half: true, options: TYPES }, { key: 'status', label: 'Status', type: 'select', half: true, options: STATUS }, { key: 'biz', label: 'Track money and people?', type: 'choice', options: [['no', 'No'], ['yes', 'Yes']], help: 'Adds money in and out, and a list of customers and contacts to follow up with.' }, { key: 'color', label: 'Colour', type: 'color' }], extra: { k: 'project' } }),
    client: () => ({ n: 'person', init: { name: '', reach: '', stage: 'lead', next: '', note: '' }, fields: [{ key: 'name', label: 'Name', required: true }, { key: 'stage', label: 'Who are they to you?', type: 'select', half: true, options: STAGES }, { key: 'next', label: 'Follow up on (optional)', type: 'date', half: true }, { key: 'reach', label: 'How to reach them', hint: 'Email, phone or @handle' }, { key: 'note', label: 'Notes', type: 'area' }], extra: { k: 'client' } }),
    exercise: () => ({ n: 'exercise', init: { name: '', muscle_group: 'Chest', equipment: 'Machine', category: 'Compound' }, fields: [{ key: 'name', label: 'Name', required: true }, { key: 'muscle_group', label: 'Muscle', type: 'select', half: true, options: MUSCLES.map((x) => [x, x]) }, { key: 'equipment', label: 'Kit', type: 'select', half: true, options: ['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Kettlebell', 'Band'].map((x) => [x, x]) }], extra: { k: 'exercise' } }),
    workout: () => ({ n: 'activity', init: { what: '', mins: 30, date: today }, fields: [{ key: 'what', label: 'What did you do?', required: true, hint: 'e.g. Run, football, yoga' }, { key: 'mins', label: 'Minutes', type: 'number', required: true, min: 1, max: 1440, half: true }, { key: 'date', label: 'Date', type: 'date', required: true, half: true }], extra: { k: 'workout' } }),
  }[kind]();
  return <Editor title={name(S.n)} fields={S.fields} value={{ ...S.init, ...value }} onClose={onClose} saveLabel={old ? 'Save' : 'Add'} onDelete={old && (() => kind === 'project' ? act.removeProject(old) : act.remove(old))}
    onSave={(v) => { if (kind === 'boss') { const b = BOSSES[+v.art]; v = { ...v, art: +v.art, name: v.name || b.name, line: b.line, ...BOSS_SIZE[v.size] }; } if (kind === 'bill') v = { ...v, auto: v.autopay === 'yes' }; const nid = old?.id || uid(); act.put({ id: nid, ...v, ...S.extra }); if (kind === 'project' && !old) app.openProject(nid); }} />;
}
