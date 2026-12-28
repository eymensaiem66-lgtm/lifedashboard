// Every number in the app (XP, coins, health, streaks...) is worked out from the saved history.
// Nothing is stored as a running total, so two synced devices can never disagree about a score.
import { addDays, weekday } from './dates.js';
import { dues } from './bills.js';

export const DIFF = {
  easy: { label: 'Easy', xp: 10, coins: 5, energy: 10, hurt: 4 },
  medium: { label: 'Medium', xp: 25, coins: 12, energy: 20, hurt: 8 },
  hard: { label: 'Hard', xp: 50, coins: 25, energy: 35, hurt: 14 },
};
export const STATS = ['body', 'mind', 'craft', 'social', 'wealth', 'spirit'];
export const BOSS_SIZE = { small: { hp: 150, coins: 60 }, medium: { hp: 400, coins: 180 }, large: { hp: 1000, coins: 500 } };

export const xpForLevel = (n) => 100 + (n - 1) * 50; // XP needed to go from level n to n+1
export function levelFrom(xp) {
  let level = 1, left = xp;
  while (left >= xpForLevel(level)) { left -= xpForLevel(level); level++; }
  return { level, into: left, need: xpForLevel(level) };
}

export const logId = (task, date) => task.type === 'habit' ? `log:${task.id}:${date}` : `log:${task.id}`;
export const isScheduled = (h, date) => date >= h.created && (h.days?.length ? h.days.includes(weekday(date)) : true);

export function derive(items, today) {
  const by = { task: [], log: [], boss: [], reward: [], buy: [], vital: [], workout: [], money: [], goal: [], event: [], session: [], routine: [], plan: [], block: [], body: [], exercise: [], cal: [], bill: [], paid: [], pot: [], save: [], review: [], project: [], client: [] };
  for (const it of Object.values(items)) if (!it.d && by[it.k]) by[it.k].push(it);
  const profile = items.profile && !items.profile.d ? items.profile : null;
  const logs = by.log.sort((a, b) => a.at - b.at);
  const done = logs.filter((l) => l.type === 'done');
  const habits = by.task.filter((t) => t.type === 'habit' && !t.paused);
  by.session.sort((a, b) => b.performed_on.localeCompare(a.performed_on) || b.at - a.at);
  const vitals = Object.fromEntries(by.vital.map((v) => [v.date, v]));

  // Money that belongs to a project is kept apart from personal money
  const biz = by.money.filter((m) => m.project); by.money = by.money.filter((m) => !m.project);
  const projects = Object.fromEntries(by.project.map((p) => [p.id, p])), running = (p) => p && p.status !== 'paused' && p.status !== 'done';

  // Outside calendars, project dates and bill dates join the person's own events, marked so they can't be edited here
  const isPaid = (id) => !!items[id] && !items[id].d;
  const event = [...by.event, ...by.cal.filter((c) => !c.hidden).flatMap((c) => (c.events || []).map((e) => ({ id: `${c.id}:${e.u}`, k: 'event', title: e.t, date: e.d, time: e.h || '', end: e.e, where: e.w, ext: c.name || 'your calendar' }))),
    ...by.bill.flatMap((b) => dues(b, addDays(today, -45), addDays(today, 75), isPaid).filter((d) => !b.stopped || d.date <= b.stopped).map((d) => ({ id: `due:${b.id}:${d.date}`, k: 'event', title: `${b.name} ${d.paid ? 'paid' : 'due'}`, date: d.date, time: '', ext: 'bill' }))),
    ...by.project.filter(running).flatMap((p) => (p.steps || []).filter((s) => s.due && !s.done).map((s) => ({ id: `ms:${p.id}:${s.id}`, k: 'event', title: `${p.name}: ${s.t}`, date: s.due, time: '', ext: 'project', project: p.id }))),
    ...by.client.filter((c) => c.next && c.stage !== 'past' && running(projects[c.project])).map((c) => ({ id: `follow:${c.id}`, k: 'event', title: `Follow up with ${c.name}`, date: c.next, time: '', ext: 'project', project: c.project }))];

  // Per-day totals
  const days = {};
  const day = (d) => (days[d] ??= { xp: 0, done: 0, failed: 0, hurt: 0, energy: 0, stats: {} });
  const stats = Object.fromEntries(STATS.map((s) => [s, 0]));
  let xp = 0, coins = 0;
  for (const l of logs) {
    const d = day(l.date);
    if (l.type === 'done') {
      xp += l.xp; coins += l.coins; d.xp += l.xp; d.done++; d.energy += l.energy;
      if (l.stat in stats) { stats[l.stat] += l.xp; d.stats[l.stat] = (d.stats[l.stat] || 0) + l.xp; }
    } else { d.failed++; d.hurt += l.hurt || 0; }
  }

  // Bosses: XP earned while a boss is active is damage to it
  const dmg = {}, lastHit = {};
  for (const l of done) if (l.boss) { dmg[l.boss] = (dmg[l.boss] || 0) + l.xp; lastHit[l.boss] = l.at; }
  const bosses = by.boss.sort((a, b) => a.at - b.at).map((b) => {
    const taken = dmg[b.id] || 0;
    return { ...b, taken: Math.min(taken, b.hp), left: Math.max(0, b.hp - taken), beaten: taken >= b.hp, beatenAt: taken >= b.hp ? lastHit[b.id] : null };
  });
  for (const b of bosses) if (b.beaten) coins += b.coins;
  const boss = bosses.find((b) => !b.beaten) || null;

  // Health: failing hurts, finishing heals. Days with no activity are rest days and never hurt.
  const has = new Set(logs.map((l) => l.id));
  const active = [...new Set([...Object.keys(days), ...Object.keys(vitals)])].filter((d) => d <= today).sort();
  let hp = 100, knockouts = 0;
  if (active.length) {
    for (let d = active[0]; d <= today; d = addDays(d, 1)) {
      const x = days[d];
      if (d !== active[0]) hp = Math.min(100, hp + 4);
      if (x) hp = Math.min(100, hp + x.done);
      if (!profile?.gentle && (x || vitals[d])) {
        let hurt = x?.hurt || 0;
        if (d < today) hurt += Math.min(12, 3 * habits.filter((h) => isScheduled(h, d) && !has.has(logId(h, d))).length);
        hp -= hurt;
        if (hp <= 0) { knockouts++; hp = 100; }
      }
    }
  }
  const spent = by.buy.reduce((n, b) => n + b.cost, 0);
  const wallet = Math.max(0, coins - knockouts * 20 - spent);

  // Energy: refills daily; sleep changes the size of the tank
  const sleep = vitals[today]?.sleep;
  const energyMax = sleep == null ? 100 : sleep < 6 ? 80 : sleep >= 7.5 ? 110 : 100;
  const energy = Math.max(0, energyMax - (days[today]?.energy || 0));

  // Streaks
  const doneIds = new Set(done.map((l) => l.id));
  const streaks = {};
  for (const h of by.task) if (h.type === 'habit') {
    let n = 0;
    for (let d = today; d >= h.created; d = addDays(d, -1)) {
      if (!isScheduled(h, d)) continue;
      if (doneIds.has(logId(h, d))) n++; else if (d !== today) break;
    }
    streaks[h.id] = n;
  }
  let streak = days[today]?.done ? 1 : 0;
  for (let d = addDays(today, -1); days[d]?.done; d = addDays(d, -1)) streak++;

  const logOf = (t, date) => { const l = items[logId(t, date)]; return l && !l.d ? l : null; };
  const agenda = (date) => by.task.filter((t) => t.type === 'habit'
    ? !t.paused && isScheduled(t, date)
    : t.date === date || (date === today && t.date && t.date < today && !logOf(t)) || (logOf(t)?.date === date))
    .sort((a, b) => (a.time || '99').localeCompare(b.time || '99') || a.at - b.at);

  // Heat: what's overdue or failed today, from 0 to 5
  const heat = Math.min(5, by.task.filter((t) => t.type === 'once' && t.date && t.date < today && !logOf(t)).length + (days[today]?.failed || 0));

  return { ...by, event, biz, projects, isPaid, heat, profile, logs, done, habits, days, stats, xp, ...levelFrom(xp), coins: wallet, hp, knockouts, energy, energyMax, streaks, streak, bosses, boss, vitals, logOf, agenda };
}

// A finished workout also counts as something done
export function workoutOutcome(g, s, now = Date.now()) {
  return { id: `log:session:${s.id}`, k: 'log', session: s.id, title: s.title, stat: 'body', goal: null, date: s.performed_on, at: now, type: 'done', xp: Math.min(100, 20 + 3 * s.total_sets), coins: Math.min(50, 10 + s.total_sets), energy: Math.min(35, g.energy), boss: g.boss?.id || null };
}

// The history entry written when a task is finished or failed
export function outcome(g, task, date, type, now = Date.now()) {
  const d = DIFF[task.diff] || DIFF.medium;
  const base = { id: logId(task, date), k: 'log', task: task.id, title: task.title, stat: task.stat, goal: task.goal || null, project: task.project || null, date, at: now, type };
  if (type === 'fail') return { ...base, hurt: d.hurt };
  const bonus = 1 + Math.min(0.5, 0.1 * Math.floor((g.streaks[task.id] || 0) / 7));
  const tired = g.energy < d.energy;
  return { ...base, xp: Math.round(d.xp * bonus * (tired ? 0.5 : 1)), coins: Math.round(d.coins * bonus), energy: Math.min(d.energy, g.energy), tired, boss: g.boss?.id || null };
}
