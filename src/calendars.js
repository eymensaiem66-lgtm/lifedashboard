// Outside calendars. The private link stays on this device; only the events are saved and synced.
import { pref, uid } from './store.js';
import { addDays, todayKey } from './dates.js';
let store = null; const links = () => pref.get('calendars', {}), keep = (l) => pref.set('calendars', l);
async function save(id, text, name) {
  const { readCalendar } = await import('./ics.js'), t = todayKey(), r = readCalendar(text, addDays(t, -60), addDays(t, 240)), old = store.items[id], n = (old && !old.d && old.name) || name || r.name || 'Calendar';
  if (!old || old.d || JSON.stringify(old.events) !== JSON.stringify(r.events) || Date.now() - old.fresh > 864e5) store.put({ id, k: 'cal', at: (old && !old.d && old.at) || Date.now(), name: n, events: r.events, fresh: Date.now() });
  return n;
}
export const calendars = {
  has: (id) => !!links()[id],
  async add(raw) { const url = raw.trim().replace(/^webcal:/i, 'https:'); if (!/^https:\/\//i.test(url)) throw new Error('Paste the full link, starting with https.'); if (Object.values(links()).includes(url)) throw new Error('That calendar is already here.'); const id = 'cal:' + uid(), n = await save(id, await window.acrion.fetchCalendar(url)); keep({ ...links(), [id]: url }); return n; },
  async file(f) { if (f.size > 1e7) throw new Error('That file is over 10 MB.'); return save('cal:' + uid(), await f.text(), f.name.replace(/\.ics$/i, '').slice(0, 60)); },
  async refresh(id) { const url = links()[id]; if (url) await save(id, await window.acrion.fetchCalendar(url)); },
  forget(id) { const l = links(); delete l[id]; keep(l); },
  start(s) { store = s; if (!window.acrion?.fetchCalendar) return undefined; const all = () => Object.keys(links()).forEach((id) => { const o = store.items[id]; if (o && !o.d) calendars.refresh(id).catch(() => { /* offline: keep the last copy */ }); }); const a = setTimeout(all, 4000), i = setInterval(all, 15 * 60000); return () => { clearTimeout(a); clearInterval(i); }; },
};
