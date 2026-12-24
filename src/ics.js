// Reads calendar files and links from Google, Apple, Outlook and others, and writes one for the phone's own calendar.
import ICAL from 'ical.js';
import { addDays, keyOf, parseKey, hhmm } from './dates.js';
export function readCalendar(text, from, to, cap = 1500) {
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error('That isn’t a calendar. Check the link or file.');
  const root = new ICAL.Component(ICAL.parse(text)[0]?.constructor === Array ? ICAL.parse(text)[0] : ICAL.parse(text)), out = [], start = parseKey(from).getTime(), end = parseKey(addDays(to, 1)).getTime();
  ICAL.TimezoneService.reset(); for (const z of root.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(z);
  const byUid = {}; for (const c of root.getAllSubcomponents('vevent')) { const id = c.getFirstPropertyValue('uid') || Math.random().toString(36); (byUid[id] ??= []).push(c); }
  const push = (uid, title, s, e, allDay, where) => {
    if (allDay) { const a = keyOf(new Date(s.year, s.month - 1, s.day)); let z = e ? addDays(keyOf(new Date(e.year, e.month - 1, e.day)), -1) : a; if (z < a) z = a; for (let d = a, i = 0; d <= z && i < 60; d = addDays(d, 1), i++) if (d >= from && d <= to) out.push({ u: `${uid}:${d}`, t: title, d, w: where }); return; }
    const a = s.toJSDate(), b = e ? e.toJSDate() : a; if (a.getTime() >= end || b.getTime() < start) return; const d = keyOf(a); if (d < from) return; out.push({ u: `${uid}:${a.getTime()}`, t: title, d, h: hhmm(a), e: b > a ? hhmm(b) : undefined, w: where });
  };
  for (const [uid, list] of Object.entries(byUid)) {
    const main = list.find((c) => !c.getFirstProperty('recurrence-id')), moved = list.filter((c) => c !== main && c.getFirstProperty('recurrence-id'));
    const plain = (c) => { if (/cancelled/i.test(c.getFirstPropertyValue('status') || '')) return; const ev = new ICAL.Event(c); if (ev.startDate) push(uid, ev.summary || 'Busy', ev.startDate, ev.endDate, ev.startDate.isDate, ev.location || undefined); };
    if (!main) { moved.forEach(plain); continue; }
    if (/cancelled/i.test(main.getFirstPropertyValue('status') || '')) continue;
    const ev = new ICAL.Event(main, { exceptions: moved }); if (!ev.startDate) continue;
    if (!ev.isRecurring()) { plain(main); continue; }
    const it = ev.iterator(); let n = 0, o;
    while ((o = it.next()) && n++ < 20000) { if (o.toJSDate().getTime() >= end) break; const x = ev.getOccurrenceDetails(o); if (/cancelled/i.test(x.item.component.getFirstPropertyValue('status') || '')) continue; push(`${uid}:${o.toString()}`, x.item.summary || 'Busy', x.startDate, x.endDate, x.startDate.isDate, x.item.location || undefined); }
  }
  out.sort((a, b) => (a.d + (a.h || '')).localeCompare(b.d + (b.h || '')));
  return { name: String(root.getFirstPropertyValue('x-wr-calname') || '').slice(0, 60), events: out.slice(0, cap) };
}
const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fold = (l) => { const o = []; let cur = ''; for (const c of l) { if (new TextEncoder().encode(cur + c).length > 73) { o.push(cur); cur = ' '; } cur += c; } o.push(cur); return o.join('\r\n'); };
export function writeCalendar(entries, now = new Date()) { // entries: { id, title, date, time, days?, alarm: minutes before }
  const z = (d) => d.toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ACRION OS//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:ACRION OS'];
  for (const e of entries) { const d = e.date.replace(/-/g, ''); L.push('BEGIN:VEVENT', `UID:${esc(e.id)}@acrion-os`, `DTSTAMP:${z(now)}`, `SUMMARY:${esc(e.title)}`);
    if (e.time) { const [h, m] = e.time.split(':').map(Number); L.push(`DTSTART:${d}T${e.time.replace(':', '')}00`, `DURATION:PT15M`); void h; void m; } else L.push(`DTSTART;VALUE=DATE:${d}`);
    if (e.days) L.push(`RRULE:FREQ=WEEKLY;BYDAY=${(e.days.length ? e.days : [0, 1, 2, 3, 4, 5, 6]).map((x) => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][x]).join(',')}`);
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${e.time ? `-PT${e.alarm || 0}M` : 'PT9H'}`, 'END:VALARM', 'END:VEVENT'); }
  L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
}
