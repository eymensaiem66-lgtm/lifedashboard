import { useState } from 'preact/hooks';
import { LogIn } from 'lucide-preact';
import { useApp, Btn } from '../ui.jsx';
import { ThemePicker } from './life.jsx';
const START = [['water', 'Drink enough water', 'body', 'easy'], ['move', 'Move for 20 minutes', 'body', 'medium'], ['read', 'Read for 15 minutes', 'mind', 'easy'], ['tidy', 'Tidy one thing', 'spirit', 'easy'], ['focus', 'One hour of focused work', 'craft', 'hard'], ['people', 'Message someone you care about', 'social', 'easy']];
const PRIZES = [['episode', 'An episode, guilt-free', 30], ['takeaway', 'Takeaway night', 150], ['dayoff', 'A proper day off', 400]];
export function Welcome() {
  const { act, today, w, config, cloud, signIn } = useApp(); const [name, setName] = useState(''), [on, setOn] = useState(['water', 'move', 'read']);
  const go = (e) => { e.preventDefault();
    const at = Date.now(); START.filter(([id]) => on.includes(id)).forEach(([id, title, stat, diff], i) => act.put({ id: 'starter-' + id, k: 'task', type: 'habit', title, stat, diff, days: [], time: '', created: today, at: at + i }));
    PRIZES.forEach(([id, n, cost]) => act.put({ id: 'starter-' + id, k: 'reward', name: n, cost })); act.profile({ name: name.trim() || 'You', at }); };
  return <div class="veil"><form class="modal wide welcome" role="dialog" aria-modal="true" aria-label="Welcome" onSubmit={go}><header><h2>Welcome to ACRION OS</h2></header>
    {config && !cloud.user && <div class="row"><Btn icon={LogIn} onClick={signIn}>I already have an account</Btn></div>}
    <div class="field"><label for="wn">What should we call you?</label><input id="wn" autoFocus maxLength={40} value={name} onInput={(e) => setName(e.currentTarget.value)} /></div>
    <div class="field"><span class="lab">Pick a look</span><ThemePicker /></div>
    <div class="field"><span class="lab">Start with a few repeating {w('tasks').toLowerCase()}</span><div class="picks">{START.map(([id, t]) => <button type="button" key={id} aria-pressed={on.includes(id)} onClick={() => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id])}>{t}</button>)}</div></div>
    <footer><span class="help">You can change all of this later.</span><span class="grow" /><button class="btn main" type="submit">Start</button></footer></form></div>;
}
