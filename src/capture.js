// Turns one typed line into a task, event, spending entry and so on. Plain rules, no AI.
import { findTag } from './projects.js';
import { addDays, weekday, weekOf, parseKey, keyOf } from './dates.js';
const DAY = { sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, weds: 3, thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6 };
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const D = 'sunday|monday|tuesday|wednesday|thursday|friday|saturday|tues|weds|thurs|thur|sun|mon|tue|wed|thu|fri|sat', M = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const p2 = (n) => String(n).padStart(2, '0');
const CATS = [['Food', /\b(food|lunch|dinner|breakfast|coffee|groceries|tesco|lidl|aldi|takeaway|pizza|chicken|restaurant|snack|drinks?)\b/], ['Transport', /\b(bus|train|taxi|uber|petrol|fuel|parking|luas|dart|flight|leap)\b/], ['Home', /\b(rent|electricity|gas|bins?|internet|broadband|furniture)\b/], ['Fun', /\b(cinema|game|games|concert|netflix|spotify|night out|pub)\b/], ['Health', /\b(gym|doctor|dentist|pharmacy|chemist|protein|barber|haircut)\b/], ['Study', /\b(book|books|course|college|uni)\b/], ['Shopping', /\b(clothes|shoes|jacket|amazon|penneys|shirt)\b/]];
const STAT = [['body', /\b(gym|run|walk|workout|train|swim|football|stretch|water|sleep|cook|yoga|push|legs?|doctor|dentist)\b/], ['mind', /\b(read|study|learn|revise|book|course|exam|lecture|homework|essay)\b/], ['social', /\b(call|text|message|meet|mam|mum|dad|friend|birthday|visit|dinner with|lunch with)\b/], ['wealth', /\b(pay|invoice|bill|bank|tax|budget|sell|client|rent|money)\b/], ['spirit', /\b(meditate|pray|journal|tidy|clean|rest|laundry|mosque|church)\b/], ['craft', /\b(build|code|write|design|fix|edit|ship|record|project|post|email)\b/]];
const EVENT = /\b(meeting|appointment|appt|dentist|doctor|interview|birthday|party|wedding|flight|concert|exam|reservation|(?:dinner|lunch|coffee|drinks|call) with)\b/;
const guess = (l, t, d) => l.find(([, r]) => r.test(t))?.[0] || d;

// "#name" files the line under a project, if there is one with that name
export function parseLine(raw, today, projects) {
  const hit = findTag(raw, projects); if (!hit) return read(raw, today);
  const p = read(hit.text, today); if (!p || !['task', 'event', 'money'].includes(p.kind)) return read(raw, today);
  if (p.kind === 'money') p.value.cat = p.value.dir === 'in' ? 'Sales' : 'Other';
  if (p.kind === 'task') { p.value.stat = p.value.stat === 'mind' ? 'craft' : p.value.stat; if (!p.dated && p.value.type === 'once') p.value.date = ''; }
  p.value.project = hit.project.id; return p;
}
function read(raw, today) {
  let s = ` ${raw.trim().replace(/\s+/g, ' ')} `; const low = () => s.toLowerCase(); let m;
  const cut = (re) => { m = low().match(re); if (!m) return null; s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return m; };
  if (!raw.trim()) return null;
  const amount = (x) => +x.replace(/,(\d{3})\b/g, '$1').replace(',', '.');
  // journal, sleep
  if ((m = s.match(/^ (?:note|journal)[: ]\s*(.+) $/i))) return { kind: 'note', value: { date: today, note: m[1].trim() } };
  if ((m = low().match(/^ (?:i )?slept (?:for )?(\d+(?:[.,]\d+)?) ?(?:h|hrs?|hours?)? $/)) && amount(m[1]) <= 16) return { kind: 'sleep', value: { date: today, sleep: amount(m[1]) } };

  // when
  let date = null, days = null, time = '';
  if (cut(/ (?:every ?day|daily) /)) days = [];
  else if (cut(/ (?:every weekday|on weekdays|weekdays) /)) days = [1, 2, 3, 4, 5];
  else if (cut(/ every weekend /)) days = [6, 0];
  else if (cut(new RegExp(` every ((?:${D})s?(?:(?: ?, ?| and | & | )(?:${D})s?)*) `))) days = [...new Set(m[1].split(/[^a-z]+/).filter((x) => x && x !== 'and').map((x) => DAY[x] ?? DAY[x.replace(/s$/, '')]))];
  const setT = (h, mi, ap, bare) => { h = +h; mi = +(mi || 0); if (h > 23 || mi > 59 || (ap && (h > 12 || !h))) return false; if (ap?.startsWith('p') && h < 12) h += 12; if (ap?.startsWith('a') && h === 12) h = 0; if (bare && h >= 1 && h <= 7) h += 12; time = `${p2(h)}:${p2(mi)}`; return true; };
  const tryT = (re, f) => { const keep = s; if (cut(re) && !f(m)) s = keep; };
  tryT(/ (?:at |@ ?|by )?(\d{1,2})(?:[:.](\d{2}))? ?(am|pm|a\.m\.|p\.m\.) /, (x) => setT(x[1], x[2], x[3]));
  if (!time) tryT(/ (?:at |@ ?|by )?(\d{1,2}):(\d{2}) /, (x) => setT(x[1], x[2]));
  if (!time) tryT(/ (?:at|@) ?(\d{1,2}) /, (x) => setT(x[1], 0, null, true));
  if (!time && cut(/ (?:at )?noon /)) time = '12:00';
  if (!days) {
    if (cut(/ (?:tomorrow|tmrw|tmr|tomoz) /)) date = addDays(today, 1);
    else if (cut(/ today /)) date = today;
    else if (cut(/ tonight /)) { date = today; time ||= '20:00'; }
    else if (cut(/ in (\d{1,3}|a|an|one|two|three) (day|week|month)s? /)) { const n = { a: 1, an: 1, one: 1, two: 2, three: 3 }[m[1]] ?? +m[1]; if (m[2] === 'month') { const d = parseKey(today); date = keyOf(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()))); } else date = addDays(today, n * (m[2] === 'week' ? 7 : 1)); }
    else if (cut(/ next week /)) date = weekOf(addDays(today, 7))[0];
    else if (cut(new RegExp(` (?:on )?(next )?(${D}) (?=$|at |@)`)) || cut(new RegExp(` (?:on |this |(next ))(${D}) `)) || cut(/ (?:on )?(next )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday) /)) { const w = DAY[m[2]]; date = m[1] ? weekOf(addDays(today, 7)).find((k) => weekday(k) === w) : addDays(today, ((w - weekday(today) + 7) % 7) || 7); }
    else {
      const y = +today.slice(0, 4), make = (d, mo, yr) => { const t = new Date(yr || y, mo, d); if (t.getMonth() !== mo || t.getDate() !== d) return null; const k = keyOf(t); return !yr && k < today ? keyOf(new Date(y + 1, mo, d)) : k; };
      const keep = s; let k = null;
      if (cut(new RegExp(` (?:on )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${M})(?: (\\d{4}))? `))) k = make(+m[1], MON.indexOf(m[2].slice(0, 3)), +m[3]);
      else if (cut(new RegExp(` (?:on )?(${M}) (\\d{1,2})(?:st|nd|rd|th)?(?: (\\d{4}))? `))) k = make(+m[2], MON.indexOf(m[1].slice(0, 3)), +m[3]);
      else if (cut(/ (?:on )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))? /)) k = make(+m[1], +m[2] - 1, m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : 0);
      else if (cut(/ (?:on )?the (\d{1,2})(?:st|nd|rd|th) /)) { const c = parseKey(today); for (let i = 0; i < 3 && !k; i++) { const t = new Date(c.getFullYear(), c.getMonth() + i, +m[1]); if (t.getDate() === +m[1] && keyOf(t) >= today) k = keyOf(t); } }
      if (k) date = k; else s = keep;
    }
    if (!time) { if (cut(/ (?:in the )?morning /)) time = '09:00'; else if (cut(/ (?:in the )?afternoon /)) time = '14:00'; else if (cut(/ (?:in the )?evening /)) time = '19:00'; }
  }
  const rest = () => s.trim().replace(/^(?:to|remind me to|remember to|i need to) /i, '').replace(/ (?:at|on|by|for)$/i, '').trim();
  const cap = (t) => t ? t[0].toUpperCase() + t.slice(1) : t;

  // money
  const A = '(?:[€£$] ?)?(\\d+(?:[.,]\\d{1,3})*)(?: ?(?:€|£|\\$|eur|euro|euros|quid|pounds|dollars))?', t = ` ${s.trim()} `, tl = t.toLowerCase(), after = (x) => cap(t.slice(x.index + x[0].length).trim().replace(/^(?:on|for|at|from) /i, ''));
  if ((m = tl.match(new RegExp(`^ (?:i )?(?:spent|paid|bought) ${A} `))) && amount(m[1]) > 0) { const note = after(m); return { kind: 'money', value: { dir: 'out', amount: amount(m[1]), date: date || today, note, cat: guess(CATS, note.toLowerCase(), 'Other') } }; }
  if ((m = tl.match(new RegExp(`^ (?:i )?(got paid|received|earned|got) ${A} `))) && amount(m[2]) > 0 && (m[1] !== 'got' || /[€£$]|eur|quid/.test(m[0]))) return { kind: 'money', value: { dir: 'in', amount: amount(m[2]), date: date || today, note: after(m), cat: m[1] === 'got paid' || m[1] === 'earned' ? 'Pay' : 'Gift' } };
  if ((m = tl.match(/^ [€£$] ?(\d+(?:[.,]\d{1,3})*) (.+) $/))) { const note = cap(t.slice(t.length - m[2].length - 1).trim().replace(/^(?:on|for|at) /i, '')); return { kind: 'money', value: { dir: 'out', amount: amount(m[1]), date: date || today, note, cat: guess(CATS, note.toLowerCase(), 'Other') } }; }
  // something already done, with a length
  if ((m = tl.match(/^ (?:i )?(did|ran|played|walked|swam|cycled|trained)\b(.*?) (?:for )?(\d+(?:[.,]\d+)?) ?(m|mins?|minutes?|h|hrs?|hours?) $/))) { const mins = Math.round(amount(m[3]) * (m[4][0] === 'h' ? 60 : 1)); if (mins > 0 && mins <= 1440) return { kind: 'workout', value: { what: cap(({ ran: 'Run', walked: 'Walk', swam: 'Swim', cycled: 'Cycle', trained: 'Training' }[m[1]] || '') + m[2].replace(/ for$/, '')).trim() || 'Activity', mins, date: date || today } }; }

  let diff = 'medium'; if (cut(/ !(easy|low) /)) diff = 'easy'; else if (cut(/ !(hard|high|big) | !!? /)) diff = 'hard';
  const isEvent = cut(/^ event:? /), title = cap(rest()); if (!title) return null; const tt = title.toLowerCase();
  if (isEvent || (!days && EVENT.test(tt) && (time || date))) return { kind: 'event', value: { title, date: date || today, time } };
  return { kind: 'task', dated: !!(date || time), value: { type: days ? 'habit' : 'once', title, date: date || today, time, days: days || [], diff, stat: guess(STAT, tt, 'mind') } };
}
