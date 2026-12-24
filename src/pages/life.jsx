import { useEffect, useRef, useState } from 'preact/hooks';
import { Plus, Dumbbell, Pencil, Trash2, Minus, Download, Upload, LogIn, LogOut, Copy, Image as Img, Droplet, Moon, RefreshCw, Link2, Smartphone, CalendarDays } from 'lucide-preact';
import { useApp, Card, Btn, Empty, IconBtn, Menu, Seg, cx, Avatar } from '../ui.jsx';
import { ForgeImport } from './fitness.jsx';
import { Bars } from '../charts.jsx';
import { range, fmt, relDay, keyOf, addDays, weekday } from '../dates.js';
import { THEMES } from '../words.js';
import { pref } from '../store.js';
import { media, avatarFrom } from '../media.js';
import { calendars } from '../calendars.js';
import { Title } from './plan.jsx';

const MOODS = [['Rough', 'M8 17q4-5 8 0'], ['Low', 'M8 16q4-2.5 8 0'], ['Okay', 'M8 15.5h8'], ['Good', 'M8 14.5q4 3 8 0'], ['Great', 'M7.5 14q4.5 6 9 0z']];
const Face = ({ d }) => <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 9.5v.5M15 9.5v.5" stroke-width="2.4" /><path d={d} /></svg>;
export function CheckIn({ date }) {
  const { g, act, w, rpg } = useApp(); const v = g.vitals[date] || {};
  const step = (k, n, a, b, start) => act.vital(date, { [k]: Math.min(b, Math.max(a, (v[k] ?? start) + n)) });
  const Row = ({ k, I, label, inc, max, start, show }) => <div class="step"><I size={17} /><span>{label}</span><IconBtn icon={Minus} label={`Less ${label.toLowerCase()}`} disabled={v[k] == null || v[k] <= 0} onClick={() => step(k, -inc, 0, max, start)} /><b>{v[k] == null ? 'Not set' : show(v[k])}</b><IconBtn icon={Plus} label={`More ${label.toLowerCase()}`} onClick={() => v[k] == null ? act.vital(date, { [k]: start }) : step(k, inc, 0, max, start)} /></div>;
  return <div class="checkin"><div class="moods" role="group" aria-label="Mood">{MOODS.map(([t, d], i) => <button type="button" key={t} aria-pressed={v.mood === i + 1} onClick={() => act.vital(date, { mood: v.mood === i + 1 ? null : i + 1 })}><Face d={d} /><small>{t}</small></button>)}</div>
    <Row k="sleep" I={Moon} label="Sleep" inc={.5} max={16} start={7} show={(n) => `${n} h`} /><Row k="water" I={Droplet} label="Water" inc={1} max={20} start={1} show={(n) => `${n} ${n === 1 ? 'glass' : 'glasses'}`} />{rpg && <p class="help">Good sleep gives you more {w('energy').toLowerCase()} for the day.</p>}</div>;
}

export function Wellbeing() {
  const { g, w, act, go, today } = useApp(); const [kind, setKind] = useState('sleep'), [day, setDay] = useState(today), v = g.vitals[day] || {};
  const data = range(today, 30).map((k) => ({ key: k, v: kind === 'move' ? g.workout.filter((x) => x.date === k).reduce((n, x) => n + x.mins, 0) + Math.round(g.session.filter((x) => x.performed_on === k).reduce((n, x) => n + x.duration_seconds, 0) / 60) : g.vitals[k]?.[kind] || 0, label: fmt(k, { weekday: 'short', day: 'numeric', month: 'short' }), short: fmt(k) }));
  return <><Title action={<Btn icon={Dumbbell} onClick={() => go('fitness')}>Open {w('fitness').toLowerCase()}</Btn>}>{w('logs')}</Title><div class="two">
    <Card title={w('checkin')} action={<input type="date" aria-label="Day" value={day} max={today} onChange={(e) => e.currentTarget.value && setDay(e.currentTarget.value)} />}><CheckIn date={day} /><label class="lab" for="note">Journal</label><Note key={day} value={v.note || ''} save={(note) => act.vital(day, { note })} /></Card>
    <Card title="Last 30 days" action={<Seg label="Measure" value={kind} onChange={setKind} options={[['sleep', 'Sleep'], ['mood', 'Mood'], ['water', 'Water'], ['move', 'Workouts']]} />}><Bars data={data} unit={{ sleep: 'hours', mood: 'out of 5', water: 'glasses', move: 'minutes' }[kind]} empty="Nothing logged yet." /></Card>
    <Card title="Journal">{Object.values(g.vitals).some((x) => x.note) ? <ul class="notes">{Object.values(g.vitals).filter((x) => x.note).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10).map((x) => <li key={x.date}><button type="button" onClick={() => setDay(x.date)}><b>{relDay(x.date, today)}</b><p>{x.note}</p></button></li>)}</ul> : <Empty icon={Pencil} title="No entries yet" />}</Card></div></>;
}
function Note({ value, save }) {
  const [t, setT] = useState(value), latest = useRef({ t: value, value, save }); latest.current = { t, value: latest.current.value, save };
  const flush = () => { const l = latest.current; if (l.t !== l.value) { l.value = l.t; l.save(l.t); } };
  useEffect(() => { const l = latest.current; if (value !== l.value && l.t === l.value) { l.value = value; setT(value); } }, [value]); // picks up a note synced from another device
  useEffect(() => { const i = setTimeout(flush, 800); return () => clearTimeout(i); }, [t]); useEffect(() => { addEventListener('pagehide', flush); return () => { removeEventListener('pagehide', flush); flush(); }; }, []);
  return <textarea id="note" rows={4} value={t} onInput={(e) => setT(e.currentTarget.value)} onBlur={flush} placeholder="How did it go?" />;
}

export function ThemePicker() {
  const { theme, setTheme } = useApp();
  return <div class="themes" role="group" aria-label="Theme">{THEMES.map((t) => <button type="button" key={t.id} class={'th ' + t.id} aria-pressed={t.id === theme} onClick={() => setTheme(t.id)}><span class="sw"><i /><i /><i /></span><b>{t.name}</b><small>{t.note}</small></button>)}</div>;
}
export function Settings() {
  const { g, w, act, toast, cloud, config, PREVIEW, signIn, signOut, theme, bg, loadBg, rpg } = useApp(); const face = useRef(), [nm, setNm] = useState(g.profile?.name || ''); const imp = useRef(), pic = useRef(); const [cfg, setCfg] = useState(''), [remind, setRemind] = useState(() => pref.get('remind', false));
  const backup = () => { const text = act.export(); if (PREVIEW) return navigator.clipboard.writeText(text).then(() => toast('Backup copied. Paste it into a file to keep it.'), () => toast('Copying was blocked here.')); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = `acrion-os-backup-${keyOf(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const toggleRemind = async () => { const on = !remind; if (on && 'Notification' in window && Notification.permission === 'default') try { await Notification.requestPermission(); } catch { /* in-app reminders still work */ } setRemind(on); pref.set('remind', on); };
  const SAY = { connecting: 'Connecting…', saving: 'Saving…', synced: 'Everything is synced.', offline: 'You’re offline. Changes will sync when you’re back.', error: 'Sync hit a problem. Your changes are safe on this device.' };
  return <><Title>{w('settings')}</Title><div class="set">
    <Card title="Theme" i={0}><ThemePicker /><div class="row"><Btn icon={Img} onClick={() => pic.current.click()}>Use your own background</Btn>{bg && <Btn kind="ghost" onClick={async () => { await media.del('bg:' + theme); loadBg(); }}>Reset background</Btn>}</div><p class="help">Pictures and GIFs both work. Each theme keeps its own, on this device only.</p><input ref={pic} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (!f) return; if (!f.type.startsWith('image/')) return toast('Pick an image file.'); if (f.size > 25e6) return toast('Pick a picture under 25 MB.'); try { await media.set('bg:' + theme, f); loadBg(); } catch { toast('This device could not store that picture.'); } }} /></Card>
    <Card title="Account and sync" i={1}>
      {PREVIEW ? <p>This is the preview. Google sign-in works in the installed app and your own web version.</p>
        : cloud.user ? <><p><b>{cloud.user.name}</b><br />{cloud.user.email}</p><p role="status">{SAY[cloud.status]}</p>{cloud.status === 'error' && <p class="err">{cloud.message}</p>}<div class="row"><Btn icon={LogOut} onClick={signOut}>Sign out</Btn></div></>
        : config ? <><p>Sign in to see the same data on your phone and PC. Anything you’ve already added comes with you.</p>{cloud.status === 'error' && <p class="err">{cloud.message}</p>}<div class="row"><Btn kind="main" icon={LogIn} disabled={cloud.status === 'connecting'} onClick={signIn}>Sign in with Google</Btn></div></>
        : <><p>To turn on Google sign-in, paste the settings from your Firebase project. The setup guide has the steps.</p><textarea rows={5} aria-label="Firebase settings" value={cfg} onInput={(e) => setCfg(e.currentTarget.value)} placeholder={'apiKey: "…",\nprojectId: "…",\nappId: "…"'} /><div class="row"><Btn kind="main" disabled={!cfg.trim()} onClick={async () => { const { parseConfig } = await import('../cloud.js'); const c = parseConfig(cfg); c ? act.setFirebase(c) : toast('That’s missing an apiKey, projectId or appId.'); }}>Connect</Btn></div></>}
      {!PREVIEW && pref.get('firebase') && !cloud.user && <Btn kind="ghost" onClick={() => act.setFirebase(null)}>Remove Firebase settings</Btn>}</Card>
    <Card title="You" i={2}><div class="row nowrap"><Avatar size={56} /><input aria-label="Your name" maxLength={40} value={nm} onInput={(e) => setNm(e.currentTarget.value)} onBlur={() => nm.trim() && nm.trim() !== g.profile?.name && act.profile({ name: nm.trim() })} /></div><div class="row"><Btn icon={Upload} onClick={() => face.current.click()}>Change picture</Btn></div><input ref={face} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (f) try { act.profile({ avatar: await avatarFrom(f) }); } catch (x) { toast(x.message); } }} /></Card>
    <Card title="Fitness" i={2}><div class="row"><Seg label="Weight units" value={g.profile?.unit || 'kg'} onChange={(unit) => act.profile({ unit })} options={[['kg', 'Kilograms'], ['lb', 'Pounds']]} /><ForgeImport /></div><p class="help">Changing units changes the label, not the numbers you’ve logged.</p></Card>
    {rpg && <Card title="Game rules" i={2}><label class="switch"><input type="checkbox" checked={!!g.profile?.gentle} onChange={(e) => act.profile({ gentle: e.currentTarget.checked })} /><span><b>Gentle mode</b><small>Missing something never costs {w('hp').toLowerCase()}.</small></span></label><p class="help">Normally, failing a {w('task')} costs 4 to 14 {w('hp').toLowerCase()} and a missed repeat costs 3. Days you don’t use the app count as rest days. At zero you lose 20 {w('coins').toLowerCase()} and start again at full. Everything you finish earns XP, even in the glass themes. You just only see it here.</p></Card>}
    <Card title="Reminders" i={3}><label class="switch"><input type="checkbox" checked={remind} onChange={toggleRemind} /><span><b>Remind me at the set time</b><small>{window.acrion ? 'Also for events, 10 minutes before, and bills, the day before.' : 'Works here while ACRION OS is open.'}</small></span></label>{window.acrion?.settings ? <DeskSettings /> : null}<PhoneFile /></Card>
    <Calendars />
    <Card title="Money" i={4}><label class="lab" for="cur">Currency</label><select id="cur" value={g.profile?.currency || 'EUR'} onChange={(e) => act.profile({ currency: e.currentTarget.value })}>{['EUR', 'GBP', 'USD', 'CAD', 'AUD', 'NGN', 'INR', 'JPY', 'PLN', 'BRL', 'ZAR'].map((c) => <option key={c}>{c}</option>)}</select></Card>
    <Card title="Backup" i={5}><p>Save a copy of everything, or bring one back in.</p><div class="row"><Btn icon={PREVIEW ? Copy : Download} onClick={backup}>{PREVIEW ? 'Copy backup' : 'Save backup'}</Btn><Btn icon={Upload} onClick={() => imp.current.click()}>Restore backup</Btn></div><input ref={imp} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (f) try { toast(`Restored ${act.import(await f.text())} items.`); } catch (x) { toast(x instanceof SyntaxError ? 'That file isn’t an ACRION OS backup.' : x.message); } }} /></Card>
  </div></>;
}

function DeskSettings() { // PC only
  const [v, setV] = useState(null); useEffect(() => { window.acrion.settings().then(setV); }, []); if (!v) return null;
  const Row = ({ k, t, s }) => <label class="switch"><input type="checkbox" checked={!!v[k]} onChange={(e) => window.acrion.settings({ [k]: e.currentTarget.checked }).then(setV)} /><span><b>{t}</b><small>{s}</small></span></label>;
  return <><Row k="tray" t="Keep running when I close the window" s="It sits by the clock so reminders still arrive." /><Row k="login" t="Start with Windows" s="Opens quietly in the background." /><Row k="shortcut" t="Quick add from anywhere" s={v.shortcutFailed ? 'Another app is using Ctrl + Shift + Space, so this can’t work right now.' : 'Press Ctrl + Shift + Space.'} /></>;
}
function PhoneFile() {
  const { g, today, toast, PREVIEW } = useApp();
  const make = async () => { const { writeCalendar } = await import('../ics.js'); const l = [...g.task.filter((t) => t.time && !t.paused && (t.type === 'habit' || (t.date >= today && !g.logOf(t, t.date)))).map((t) => { let date = t.type === 'habit' ? today : t.date; if (t.type === 'habit' && t.days?.length) while (!t.days.includes(weekday(date))) date = addDays(date, 1); return { id: t.id, title: t.title, date, time: t.time, days: t.type === 'habit' ? t.days || [] : null }; }), ...g.event.filter((e) => e.date >= today && (!e.ext || e.ext === 'bill') && !/ paid$/.test(e.title)).map((e) => ({ id: e.id, title: e.title, date: e.date, time: e.time, alarm: 10 }))];
    if (!l.length) return toast('Give something a time first.'); const f = new File([writeCalendar(l)], 'acrion-reminders.ics', { type: 'text/calendar' }), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(`${l.length} reminders ready. Open the file on your phone and add them all.`); };
  return PREVIEW ? null : <><Btn icon={Smartphone} onClick={make}>Send reminders to my phone’s calendar</Btn><p class="help">Makes a file your phone’s calendar can open, with alerts that work when ACRION OS is closed. Do it again after you change things.</p></>;
}
function Calendars() {
  const { g, toast, act } = useApp(), [url, setUrl] = useState(''), [busy, setBusy] = useState(false), f = useRef(), desk = !!window.acrion?.fetchCalendar;
  const run = async (fn) => { setBusy(true); try { const r = await fn(); if (r) toast(r); setUrl(''); } catch (e) { toast(e.message); } setBusy(false); };
  return <Card title="Calendars" i={4}>{g.cal.length > 0 && <ul class="past">{g.cal.map((c) => <li key={c.id}><span><CalendarDays size={15} /></span><b>{c.name}<small>{c.events?.length || 0} events, updated {relDay(keyOf(new Date(c.fresh)))}</small></b>{calendars.has(c.id) && <IconBtn icon={RefreshCw} label={`Refresh ${c.name}`} disabled={busy} onClick={() => run(async () => { await calendars.refresh(c.id); return `${c.name} is up to date`; })} />}<IconBtn icon={Trash2} label={`Remove ${c.name}`} onClick={() => { calendars.forget(c.id); act.remove(c); }} /></li>)}</ul>}
    {desk ? <><label class="lab" for="calurl">Add by link</label><div class="capline"><input id="calurl" type="url" placeholder="https://calendar.google.com/…/basic.ics" value={url} onInput={(e) => setUrl(e.currentTarget.value)} /><Btn kind="main" icon={Link2} disabled={!url.trim() || busy} onClick={() => run(async () => `${await calendars.add(url)} added`)}>Add</Btn></div><p class="help">In Google Calendar on a computer: Settings, your calendar, Integrate calendar, then copy “Secret address in iCal format”. It updates every 15 minutes. Treat the link like a password.</p></> : <p>Add a live calendar link in the Windows app. With Google sign-in on, its events show up here too.</p>}
    <div class="row"><Btn icon={Upload} disabled={busy} onClick={() => f.current.click()}>Import a calendar file</Btn></div><input ref={f} type="file" accept=".ics,text/calendar" hidden onChange={(e) => { const x = e.currentTarget.files[0]; e.currentTarget.value = ''; if (x) run(async () => `${await calendars.file(x)} added`); }} /></Card>;
}
