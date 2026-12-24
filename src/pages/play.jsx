import { useRef } from 'preact/hooks';
import { Plus, Swords, Trophy, Coins, Gift, Trash2, Pencil, Upload, Flame, ListChecks, Star } from 'lucide-preact';
import { useApp, Card, Btn, Empty, Menu, Meter, Avatar, STAT_ICON, Editor, cx } from '../ui.jsx';
import { Radar, Roll, colorOf } from '../charts.jsx';
import { BossArt, Portrait, AVATARS, KanjiText } from '../art.jsx';
import { STATS, levelFrom } from '../game.js';
import { keyOf, relDay } from '../dates.js';
import { avatarFrom } from '../media.js';
import { Title } from './plan.jsx';
import { useState } from 'preact/hooks';

export function Challenges() {
  const { g, w, edit, act, today, agendaToday, css } = useApp(); const b = g.boss, won = g.bosses.filter((x) => x.beaten).reverse(), queue = g.bosses.filter((x) => !x.beaten && x !== b);
  return <><Title sub={`Every XP you earn counts as ${w('dmg')}.`} action={<Btn icon={Plus} onClick={() => edit('boss')}>{w('startBoss')}</Btn>}>{w('boss')}</Title>
    {b ? <Card class="arena" key={b.id}><KanjiText t="警告" down class="warnjp" /><BossArt n={b.art} hurt={b.taken / b.hp} coast={css === 'coast'} /><div class="foe"><h2>{b.name}</h2><p class="quote">{b.line}</p><Meter kind="boss" value={b.left} max={b.hp} label={w('hp')} text={`${b.left} / ${b.hp} left`} /><p>Beat it for <b>{b.coins} {w('coins').toLowerCase()}</b>. {((n) => n ? `${n} ${w(n === 1 ? 'task' : 'tasks').toLowerCase()} left today to hit it with.` : `Nothing left today. Add a ${w('task')} to keep hitting it.`)(agendaToday.filter((t) => !g.logOf(t, today)).length)}</p>
      <h3>Recent hits</h3><ul class="hits">{g.done.filter((l) => l.boss === b.id).slice(-5).reverse().map((l) => <li key={l.id}><b>−{l.xp}</b>{l.title}<small>{relDay(l.date, today)}</small></li>)}{!b.taken && <li>No hits yet. Finish a {w('task')} to land the first.</li>}</ul><div class="row"><Btn kind="ghost" icon={Trash2} onClick={() => act.remove(b)}>Give up</Btn></div></div></Card>
      : <Card><Empty icon={Swords} title={w('noboss')}><p>Name the thing that holds you back, then beat it by getting things done.</p><Btn kind="main" onClick={() => edit('boss')}>{w('startBoss')}</Btn></Empty></Card>}
    {queue.length > 0 && <Card title="Up next"><ul class="past">{queue.map((x) => <li key={x.id}><span><Swords size={15} /></span><b>{x.name}</b><small>{x.hp} XP</small><Menu label={`More for ${x.name}`} items={[[Trash2, 'Delete', () => act.remove(x)]]} /></li>)}</ul></Card>}
    {won.length > 0 && <Card title={w('beaten')}><div class="trophies">{won.map((x) => <div key={x.id}><BossArt n={x.art} hurt={1} coast={css === 'coast'} /><b>{x.name}</b><small>{relDay(keyOf(new Date(x.beatenAt)), today)}</small></div>)}</div></Card>}</>;
}

export function Hero() {
  const { g, w, act, toast, rpg, css } = useApp(); const p = g.profile || {}, file = useRef(), [ed, setEd] = useState(false);
  const best = Math.max(0, ...Object.values(g.streaks)), beaten = g.bosses.filter((b) => b.beaten).length;
  const badges = [[ListChecks, 'First one done', g.done.length >= 1], [ListChecks, '50 done', g.done.length >= 50], [Flame, '7 day streak', g.streak >= 7 || best >= 7], [Flame, '30 in a row', best >= 30], [Star, 'Level 5', g.level >= 5], [Star, 'Level 10', g.level >= 10], [Trophy, `First ${w('Boss').toLowerCase()} beaten`, beaten >= 1], [Trophy, `Five ${w('boss').toLowerCase()} beaten`, beaten >= 5]];
  return <><Title action={<Btn icon={Pencil} onClick={() => setEd(true)}>Edit</Btn>}>{w('hero')}</Title><div class="hero">
    <Card class="idcard" i={0}><Avatar size={rpg ? 210 : 132} /><h2>{p.name || 'You'}</h2>{p.role && <p class="role">{p.role}</p>}{p.motto && <p class="quote">“{p.motto}”</p>}<strong class="lv">{w('level')} <Roll value={g.level} /></strong>
      <Meter kind="xp" value={g.into} max={g.need} label={w('xp')} /><Meter kind="hp" value={g.hp} max={100} label={w('hp')} /><Meter kind="en" value={g.energy} max={g.energyMax} label={w('energy')} />
      <div class="faces" role="group" aria-label="Choose a portrait">{Array.from({ length: AVATARS }, (_, i) => <button type="button" key={i} aria-label={`Portrait ${i + 1}`} aria-pressed={!p.avatar && (p.face || 0) === i} onClick={() => act.profile({ face: i, avatar: null })}><Portrait n={i} coast={css === 'coast'} /></button>)}<button type="button" aria-label="Use your own picture" title="Use your own picture" onClick={() => file.current.click()}><Upload size={18} /></button></div>
      <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (f) try { act.profile({ avatar: await avatarFrom(f) }); } catch (x) { toast(x.message); } }} /></Card>
    <Card i={1} title="Stats" sub={`Each ${w('task')} builds one of these`}><Radar parts={STATS.map((s) => ({ name: w(s), v: g.stats[s] }))} /><ul class="statlist">{STATS.map((s) => { const I = STAT_ICON[s], l = levelFrom(g.stats[s]); return <li key={s}><span class="bubble" style={{ '--c': colorOf(s) }}><I size={16} /></span><div><Meter value={l.into} max={l.need} label={w(s)} text={`${w('level')} ${l.level}`} /></div></li>; })}</ul></Card>
    <Card i={2} class="badges" title="Badges" sub={`${badges.filter((b) => b[2]).length} of ${badges.length}`}><ul>{badges.map(([I, t, on]) => <li key={t} class={on ? 'on' : ''}><I size={20} /><span>{t}</span><small>{on ? 'Earned' : 'Locked'}</small></li>)}</ul></Card></div>
    {ed && <Editor title="Edit profile" value={{ name: '', role: '', motto: '', ...p }} fields={[{ key: 'name', label: 'Name', required: true }, { key: 'role', label: w('role') }, { key: 'motto', label: w('motto') }]} onSave={({ name, role, motto }) => act.profile({ name, role, motto })} onClose={() => setEd(false)} />}</>;
}

export function Rewards() {
  const { g, w, edit, act, today } = useApp(); const list = g.reward.sort((a, b) => a.cost - b.cost), C = w('coins').toLowerCase();
  return <><Title sub="You set the prizes. Getting things done pays for them." action={<Btn icon={Plus} onClick={() => edit('reward')}>New {w('reward')}</Btn>}>{w('shop')}</Title>
    <Card class="purse accent"><Coins size={26} /><strong><Roll value={g.coins} /></strong><span>{C} to spend</span></Card>
    {list.length ? <div class="shelf">{list.map((r, i) => <Card key={r.id} i={i + 1}><div class="rw"><span class="bubble"><Gift size={18} /></span><Menu label={`More for ${r.name}`} items={[[Pencil, 'Edit', () => edit('reward', r)], [Trash2, 'Delete', () => act.remove(r)]]} /></div><h2>{r.name}</h2><Btn kind={g.coins >= r.cost ? 'main' : 'soft'} disabled={g.coins < r.cost} onClick={() => act.buy(r)}>{g.coins >= r.cost ? `${w('buy')} for ${r.cost}` : `${r.cost - g.coins} more ${C}`}</Btn></Card>)}</div>
      : <Card><Empty icon={Gift} title="Nothing on the shelf"><p>Add things you’d enjoy: a takeaway, a film, an hour of gaming.</p><Btn kind="main" icon={Plus} onClick={() => edit('reward')}>New {w('reward')}</Btn></Empty></Card>}
    {g.buy.length > 0 && <Card title="Bought"><ul class="past">{g.buy.sort((a, b) => b.at - a.at).slice(0, 12).map((b) => <li key={b.id}><span><Gift size={15} /></span><b>{b.name}</b><small>{relDay(keyOf(new Date(b.at)), today)}</small><em>−{b.cost}</em></li>)}</ul></Card>}</>;
}
