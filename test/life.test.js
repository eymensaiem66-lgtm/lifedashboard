import test from 'node:test';
import assert from 'node:assert/strict';
process.env.TZ = 'Europe/Dublin';
const { parseLine } = await import('../src/capture.js'), B = await import('../src/bills.js'), { derive, outcome } = await import('../src/game.js'), { remindersBetween } = await import('../src/reminders.js'), { weekReview, patterns } = await import('../src/review.js'), { readCalendar, writeCalendar } = await import('../src/ics.js'), { addDays } = await import('../src/dates.js');
const T = '2026-12-24'; // a Thursday
const P = (s) => { const r = parseLine(s, T); return r && { kind: r.kind, ...r.value }; };
test('capture: dates and times', () => {
  for (const [s, title, date, time] of [
    ['gym tomorrow 6pm', 'Gym', '2026-12-25', '18:00'], ['finish essay by 5pm', 'Finish essay', T, '17:00'], ['buy milk', 'Buy milk', T, ''], ['email Sean friday', 'Email Sean', '2026-12-25', ''], ['clean car next friday at 10', 'Clean car', '2027-01-01', '10:00'],
    ['post video thursday', 'Post video', '2026-12-31', ''], ['renew passport 3rd of march', 'Renew passport', '2027-03-03', ''], ['send invoice 28/12', 'Send invoice', '2026-12-28', ''], ['call bank in 3 days 9:30', 'Call bank', '2026-12-27', '09:30'], ['remind me to stretch tonight', 'Stretch', T, '20:00'],
    ['tidy desk at 7', 'Tidy desk', T, '19:00'], ['read 1984 tomorrow', 'Read 1984', '2026-12-25', ''], ['I may paint the shed', 'I may paint the shed', T, ''], ['fix sat nav', 'Fix sat nav', T, ''], ['pay rent the 1st', 'Pay rent', '2027-01-01', ''], ['laundry tomorrow morning', 'Laundry', '2026-12-25', '09:00'], ['run 30/2', 'Run 30/2', T, ''], ['wake up 12am', 'Wake up', T, '00:00']])
    assert.deepEqual([P(s).title, P(s).date, P(s).time], [title, date, time], s);
});
test('capture: repeats, events, money, sleep, activity, notes', () => {
  assert.deepEqual([P('read every day').type, P('read every day').days], ['habit', []]); assert.deepEqual(P('gym every mon, wed and fri 7am').days, [1, 3, 5]); assert.equal(P('gym every mon, wed and fri 7am').time, '07:00'); assert.deepEqual(P('stand up every weekday').days, [1, 2, 3, 4, 5]);
  assert.deepEqual(P('dentist tuesday 2:30pm'), { kind: 'event', title: 'Dentist', date: '2026-12-29', time: '14:30' }); assert.equal(P('dinner with Mam saturday 7pm').kind, 'event');
  assert.deepEqual(P('spent 12.50 on lunch'), { kind: 'money', dir: 'out', amount: 12.5, date: T, note: 'Lunch', cat: 'Food' }); assert.equal(P('spent €1,200 on rent').amount, 1200); assert.equal(P('paid 9,99 for spotify').amount, 9.99); assert.equal(P('got paid 850').cat, 'Pay'); assert.equal(P('€4 coffee').amount, 4); assert.equal(P('got 3 eggs').kind, 'task');
  assert.deepEqual(P('slept 7.5h'), { kind: 'sleep', date: T, sleep: 7.5 }); assert.deepEqual(P('ran 5k for 30 mins'), { kind: 'workout', what: 'Run 5k', mins: 30, date: T }); assert.equal(P('note: good day').note, 'good day');
  assert.equal(P('write report !hard').diff, 'hard'); assert.equal(P('   '), null); assert.equal(P('tomorrow'), null);
});
test('bills: month ends, leap years, paying, auto, cost', () => {
  const b = { id: 'r', k: 'bill', name: 'Rent', amount: 800, cycle: 'monthly', first: '2027-01-31' }; assert.deepEqual([0, 1, 2, 3].map((n) => B.dueAt(b, n)), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.equal(B.dueAt({ cycle: 'yearly', first: '2028-02-29' }, 1), '2029-02-28'); const paid = new Set(); assert.equal(B.nextDue(b, '2027-02-01', (i) => paid.has(i)), '2027-01-31'); paid.add(B.paidId(b, '2027-01-31')); assert.equal(B.nextDue(b, '2027-02-01', (i) => paid.has(i)), '2027-02-28');
  assert.equal(B.payment(b, '2027-01-31')[1].id, B.payment(b, '2027-01-31')[1].id); assert.equal(B.autoDue([{ ...b, auto: true }], '2027-03-01', () => false).length, 2); assert.equal(Math.round(B.perMonth({ amount: 120, cycle: 'yearly' })), 10); assert.equal(B.nextDue({ ...b, cycle: 'once' }, T, () => true), null);
});
const items = (...l) => Object.fromEntries(l.map((i) => [i.id, i]));
test('reminders fire once in their window, with lead time, across midnight', () => {
  const at = (h, m, d = 24) => new Date(2026, 11, d, h, m).getTime(), g = derive(items({ id: 'a', k: 'task', type: 'once', title: 'A', date: T, time: '18:00', at: 1, created: T }, { id: 'e', k: 'event', title: 'E', date: '2026-12-25', time: '00:05' }, { id: 'b', k: 'bill', name: 'Net', amount: 10, cycle: 'monthly', first: '2026-12-25' }), T);
  assert.deepEqual(remindersBetween(g, T, at(17, 59), at(18, 0)).map((r) => r.title), ['A']); assert.equal(remindersBetween(g, T, at(18, 0), at(18, 1)).length, 0); assert.deepEqual(remindersBetween(g, T, at(23, 54), at(23, 55)).map((r) => r.title), ['E']); assert.deepEqual(remindersBetween(g, T, at(8, 59), at(9, 0)).map((r) => r.title), ['Net is due tomorrow']);
});
test('weekly review and patterns', () => {
  const l = []; const h = { id: 'h', k: 'task', type: 'habit', title: 'Read', diff: 'easy', stat: 'mind', created: addDays(T, -40), at: 1 }; l.push(h);
  for (let i = 1; i <= 30; i++) { const d = addDays(T, -i), good = i % 2; l.push({ id: 'vital:' + d, k: 'vital', date: d, sleep: good ? 8 : 6 }); for (let n = 0; n < (good ? 4 : 1); n++) l.push({ id: `log:x${i}${n}`, k: 'log', type: 'done', title: 'x', date: d, at: i * 100 + n, xp: 1, coins: 1, energy: 1 }); }
  const g = derive(items(...l, { id: 's', k: 'task', type: 'once', title: 'Slip', date: '2026-12-22', at: 1 }), T), w = weekReview(g, '2026-12-21', T); assert.deepEqual(w.slipped.map((x) => x.title), ['Slip']); assert.equal(w.now.done, 9); assert.equal(w.habits[0].due, 4);
  const p = patterns(g, T); assert.match(p[0].title, /7\+ hours/); assert.match(p[0].text, /^4 things.*1 with/); assert.equal(patterns(derive(items(h), T), T).length, 0);
});
const ICS = (b) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:Work\r\nBEGIN:VTIMEZONE\r\nTZID:America/New_York\r\nBEGIN:DAYLIGHT\r\nTZOFFSETFROM:-0500\r\nTZOFFSETTO:-0400\r\nDTSTART:19700308T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU\r\nEND:DAYLIGHT\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:-0400\r\nTZOFFSETTO:-0500\r\nDTSTART:19701101T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n${b}END:VCALENDAR\r\n`;
test('calendars: time zones, repeats, moved and cancelled dates, all-day spans', () => {
  const r = readCalendar(ICS('BEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Standup\\, daily\r\nDTSTART;TZID=America/New_York:20261221T090000\r\nDTEND;TZID=America/New_York:20261221T093000\r\nRRULE:FREQ=DAILY;COUNT=5\r\nEXDATE;TZID=America/New_York:20261222T090000\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:1\r\nRECURRENCE-ID;TZID=America/New_York:20261223T090000\r\nSUMMARY:Standup moved\r\nDTSTART;TZID=America/New_York:20261223T110000\r\nDTEND;TZID=America/New_York:20261223T113000\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:2\r\nSUMMARY:Trip\r\nDTSTART;VALUE=DATE:20261226\r\nDTEND;VALUE=DATE:20261229\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:3\r\nSUMMARY:Off\r\nSTATUS:CANCELLED\r\nDTSTART:20261224T100000Z\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:4\r\nSUMMARY:UTC\r\nDTSTART:20260701T100000Z\r\nEND:VEVENT\r\n'), '2026-06-01', '2027-01-31');
  assert.equal(r.name, 'Work'); assert.deepEqual(r.events.map((e) => [e.t, e.d, e.h]), [['UTC', '2026-07-01', '11:00'], ['Standup, daily', '2026-12-21', '14:00'], ['Standup moved', '2026-12-23', '16:00'], ['Standup, daily', '2026-12-24', '14:00'], ['Standup, daily', '2026-12-25', '14:00'], ['Trip', '2026-12-26', undefined], ['Trip', '2026-12-27', undefined], ['Trip', '2026-12-28', undefined]]);
  assert.throws(() => readCalendar('<html>', T, T), /isn’t a calendar/);
  const g = derive(items({ id: 'cal:1', k: 'cal', name: 'Work', events: r.events }), T); assert.equal(g.event.filter((e) => e.date === T)[0].ext, 'Work');
});
test('phone calendar file reads back the same, long titles included', () => {
  const t = 'Très long title, with; marks ' + 'x'.repeat(90), f = writeCalendar([{ id: 'a', title: t, date: T, time: '18:00', alarm: 0 }, { id: 'h', title: 'Read', date: T, time: '08:00', days: [1, 4], alarm: 0 }]);
  assert.ok(f.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)); const r = readCalendar(f, T, '2027-01-02'); assert.equal(r.events.find((e) => e.h === '18:00').t, t); assert.deepEqual(r.events.filter((e) => e.t === 'Read').map((e) => e.d), [T, '2026-12-28', '2026-12-31']);
});
