// Projects and businesses: what's next, how far along, what the money looks like, and what has gone quiet.
import { keyOf, addDays } from './dates.js';
export const STATUS = [['idea', 'Idea'], ['building', 'Building'], ['live', 'Live'], ['paused', 'Paused'], ['done', 'Finished']];
export const TYPES = [['app', 'App or software'], ['business', 'Business'], ['work', 'Work or a team'], ['study', 'Study'], ['other', 'Something else']];
export const STAGES = [['lead', 'Could be a customer'], ['talking', 'Talking'], ['customer', 'Customer'], ['partner', 'Partner or contact'], ['past', 'Not right now']];
export const BIZ_IN = ['Sales', 'Client work', 'Other'], BIZ_OUT = ['Ads', 'Stock', 'Software', 'Shipping', 'Fees', 'Samples', 'Other'];
export const QUIET = 14;
const slug = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export const tagOf = (p) => slug(p.name);

// "#uni" finds UniBlueprint, as long as only one project starts that way
export function findTag(text, projects) {
  const m = ` ${text} `.match(/\s#([\p{L}\p{N}_-]+)(?=\s)/u); if (!m || !projects?.length) return null;
  const t = slug(m[1]), exact = projects.filter((p) => tagOf(p) === t), near = t ? projects.filter((p) => tagOf(p).startsWith(t)) : [], p = exact[0] || (near.length === 1 ? near[0] : null);
  return p && { project: p, text: ` ${text} `.replace(m[0], '').replace(/\s+/g, ' ').trim() };
}

export const milestoneLog = (p, m) => `log:ms:${p.id}:${m.id}`;
// Finishing a milestone counts as something done. On the RPG side it's also a solid hit on the boss.
export const milestoneOutcome = (g, p, m, date, now = Date.now()) => ({ id: milestoneLog(p, m), k: 'log', project: p.id, title: m.t, stat: 'craft', goal: null, date, at: now, type: 'done', xp: 60, coins: 30, energy: 0, boss: g.boss?.id || null });

export function projectStats(g, p, today) {
  const tasks = g.task.filter((t) => t.project === p.id), once = tasks.filter((t) => t.type === 'once'), open = once.filter((t) => !g.logOf(t, today)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.time || '9').localeCompare(b.time || '9') || a.at - b.at), logs = g.done.filter((l) => l.project === p.id);
  const steps = p.steps || [], left = steps.filter((s) => !s.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')), byMs = steps.length > 0, n = byMs ? steps.length - left.length : once.length - open.length, of = byMs ? steps.length : once.length;
  const money = g.biz.filter((x) => x.project === p.id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at), sum = (l, d) => l.filter((x) => x.dir === d).reduce((a, x) => a + x.amount, 0), month = money.filter((x) => x.date.slice(0, 7) === today.slice(0, 7));
  const clients = g.client.filter((c) => c.project === p.id).sort((a, b) => (a.next || '9').localeCompare(b.next || '9') || a.at - b.at);
  const last = Math.max(p.at || 0, p.u || 0, ...[...tasks, ...money, ...clients].map((x) => x.u || x.at || 0), ...logs.map((l) => l.at || 0)), touched = keyOf(new Date(last)), active = p.status === 'building' || p.status === 'live';
  return { tasks, open, done: once.filter((t) => g.logOf(t, today)).length, habits: tasks.filter((t) => t.type === 'habit'), steps, left, n, of, unit: byMs ? 'milestones' : 'tasks', pct: of ? n / of : 0, next: open[0] ? { task: open[0], t: open[0].title, date: open[0].date } : left[0] ? { t: left[0].t, date: left[0].due } : null,
    money, in: sum(money, 'in'), out: sum(money, 'out'), min: sum(month, 'in'), mout: sum(month, 'out'), clients, follow: clients.filter((c) => c.next && c.next <= today && c.stage !== 'past'), touched, active, quiet: active && touched < addDays(today, -QUIET) };
}
const RANK = { building: 0, live: 1, idea: 2, paused: 3, done: 4 };
export const sorted = (l) => l.slice().sort((a, b) => (RANK[a.status] ?? 2) - (RANK[b.status] ?? 2) || a.at - b.at);
