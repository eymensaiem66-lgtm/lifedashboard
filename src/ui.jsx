import { createContext } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { Check, Dumbbell, Brain, Hammer, Users, Banknote, Sparkles, X, Flame, Clock, EllipsisVertical, Pencil, Trash2, Skull, Undo2, Zap, Pause, Play } from 'lucide-preact';
import { Portrait } from './art.jsx';
import { DIFF } from './game.js';
import { relDay } from './dates.js';
import { COLORS } from './habits.js';
export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
export const STAT_ICON = { body: Dumbbell, mind: Brain, craft: Hammer, social: Users, wealth: Banknote, spirit: Sparkles };
export const cx = (...a) => a.filter(Boolean).join(' ');

export const Card = ({ class: c, title, sub, action, children, i = 0, ...r }) => <section class={cx('card', c)} style={{ '--i': i }} {...r}>
  {title && <header><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{action}</header>}{children}</section>;
export const Btn = ({ kind = 'soft', icon: I, children, class: c, ...r }) => <button type="button" class={cx('btn', kind, c)} {...r}>{I && <I size={16} />}{children}</button>;
export const IconBtn = ({ icon: I, label, class: c, ...r }) => <button type="button" class={cx('icon', c)} aria-label={label} title={label} {...r}><I size={18} /></button>;
export const Empty = ({ icon: I, title, children }) => <div class="empty">{I && <I size={26} />}<b>{title}</b>{children}</div>;
export const Seg = ({ value, onChange, options, label }) => <div class="seg" role="group" aria-label={label}>{options.map(([v, t]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>;
export const Meter = ({ value, max, kind, label, text }) => <div class={cx('meter', kind)}><div><span>{label}</span><b>{text ?? `${Math.round(value)} / ${max}`}</b></div><div class="track" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemax={max}><i style={{ width: `${Math.min(100, value / max * 100)}%` }} /></div></div>;
export function Avatar({ size = 40 }) {
  const { g, css } = useApp(); const p = g.profile;
  return <span class="avatar" style={{ width: `${size}px`, height: `${size}px` }}>{p?.avatar ? <img src={p.avatar} alt="" /> : <Portrait n={p?.face || 0} coast={css === 'coast'} />}</span>;
}
export function Modal({ title, onClose, children, wide }) {
  const ref = useRef();
  useEffect(() => {
    const was = document.activeElement, el = ref.current;
    (el.querySelector('[data-first]') || el).focus();
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab') { const f = [...el.querySelectorAll('button,input,select,textarea,a[href]')].filter((x) => !x.disabled && x.offsetParent); const a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    el.addEventListener('keydown', key); return () => { el.removeEventListener('keydown', key); was?.focus?.(); };
  }, []);
  return <div class="veil" onPointerDown={(e) => e.target === e.currentTarget && onClose()}><div class={cx('modal', wide && 'wide')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}><header><h2>{title}</h2><IconBtn icon={X} label="Close" onClick={onClose} /></header>{children}</div></div>;
}
const DAYS = [[1, 'M'], [2, 'T'], [3, 'W'], [4, 'T'], [5, 'F'], [6, 'S'], [0, 'S']], DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// One form for every kind of item. fields: { key, label, type, options, required, show(values) }
export function Editor({ title, fields, value, onSave, onDelete, onClose, saveLabel = 'Save' }) {
  const [v, set] = useState(value), [err, setErr] = useState(null), [sure, setSure] = useState(false);
  const up = (k, x) => { set((o) => ({ ...o, [k]: x })); setErr(null); };
  const submit = (e) => {
    e.preventDefault();
    for (const f of fields) if (!f.show || f.show(v)) {
      const x = v[f.key];
      if ((typeof f.required === 'function' ? f.required(v) : f.required) && (x == null || String(x).trim() === '')) return setErr([f.key, `Add ${f.label.toLowerCase()} first.`]);
      if (f.type === 'number' && x !== '' && x != null && (!Number.isFinite(+x) || +x < (f.min ?? 0) || +x > (f.max ?? 1e9))) return setErr([f.key, `Enter a number from ${f.min ?? 0} to ${(f.max ?? 1e9).toLocaleString()}.`]);
    }
    const out = { ...v }; for (const f of fields) { if (f.type === 'number') out[f.key] = v[f.key] === '' || v[f.key] == null ? null : +v[f.key]; else if (typeof out[f.key] === 'string') out[f.key] = out[f.key].trim(); }
    onSave(out); onClose();
  };
  return <Modal title={title} onClose={onClose}><form class="form" onSubmit={submit} noValidate>
    {fields.filter((f) => !f.show || f.show(v)).map((f, i) => { const id = 'f-' + f.key, p = { id, value: v[f.key] ?? '', onInput: (e) => up(f.key, e.currentTarget.value), 'data-first': i === 0 ? true : undefined, placeholder: f.hint, 'aria-invalid': err?.[0] === f.key || undefined };
      return <div class={cx('field', f.half && 'half')} key={f.key}>
        {['choice', 'days', 'steps', 'color'].includes(f.type) ? <span class="lab">{f.label}</span> : <label for={id}>{f.label}</label>}
        {f.type === 'choice' ? <Seg label={f.label} value={v[f.key]} onChange={(x) => up(f.key, x)} options={f.options} />
          : f.type === 'select' ? <select {...p} onInput={undefined} onChange={(e) => up(f.key, e.currentTarget.value)}>{f.options.map(([o, t]) => <option key={o} value={o}>{t}</option>)}</select>
          : f.type === 'color' ? <div class="swatches" role="group" aria-label={f.label}>{COLORS.map(([c, n]) => <button type="button" key={n} aria-label={n} title={n} aria-pressed={(v[f.key] || '') === c} style={c ? { '--sw': c } : undefined} onClick={() => up(f.key, c)}>{(v[f.key] || '') === c && <Check size={16} />}</button>)}</div>
          : f.type === 'area' ? <textarea {...p} rows={3} />
          : f.type === 'days' ? <div class="days">{DAYS.map(([d, t]) => <button type="button" key={d} aria-label={DAYN[d]} aria-pressed={v.days?.includes(d)} onClick={() => up('days', v.days?.includes(d) ? v.days.filter((x) => x !== d) : [...(v.days || []), d])}>{t}</button>)}</div>
          : <input {...p} type={f.type || 'text'} inputMode={f.type === 'number' ? 'decimal' : undefined} step="any" maxLength={f.type ? undefined : 120} />}
        {err?.[0] === f.key && <p class="err" role="alert">{err[1]}</p>}{f.help && <p class="help">{f.help}</p>}
      </div>; })}
    <footer>{onDelete && (sure ? <Btn kind="danger" icon={Trash2} onClick={() => { onDelete(); onClose(); }}>Yes, delete</Btn> : <Btn kind="ghost" icon={Trash2} onClick={() => setSure(true)}>Delete</Btn>)}<span class="grow" /><Btn kind="ghost" onClick={onClose}>Cancel</Btn><button class="btn main" type="submit">{saveLabel}</button></footer>
  </form></Modal>;
}
export function Menu({ items, label }) {
  const [open, set] = useState(false); const ref = useRef();
  useEffect(() => { if (!open) return; const f = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) set(false); }; addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; }, [open]);
  return <div class="menu" ref={ref}><IconBtn icon={EllipsisVertical} label={label} aria-expanded={open} onClick={() => set(!open)} />{open && <div class="pop">{items.filter(Boolean).map(([I, t, f]) => <button type="button" key={t} onClick={() => { set(false); f(); }}><I size={16} />{t}</button>)}</div>}</div>;
}
export function TaskRow({ task: t, date, inProject }) {
  const { g, w, act, edit, today, rpg } = useApp(); const log = g.logOf(t, date), D = DIFF[t.diff] || DIFF.medium, S = STAT_ICON[t.stat] || Sparkles, late = t.type === 'once' && !log && !!t.date && t.date < today, P = !inProject && g.projects[t.project], soon = date > today;
  return <li class={cx('task', log && log.type, late && 'late')}>
    <button type="button" class="tick" disabled={soon} aria-pressed={log?.type === 'done'} aria-label={log ? `Undo ${t.title}` : `Finish ${t.title}`} onClick={(e) => act.toggle(t, date, e)}>{log?.type === 'fail' ? <X size={16} /> : <Check size={16} />}</button>
    <button type="button" class="body" onClick={() => edit('task', t)}><b>{t.title}</b><span><em class="area"><S size={13} />{w(t.stat)}</em>{t.time && <em><Clock size={13} />{t.time}</em>}{t.type === 'habit' && g.streaks[t.id] > 0 && <em class="flame"><Flame size={13} />{g.streaks[t.id]}</em>}{P && <em class="ptag" style={P.color ? { '--hc': P.color } : undefined}>{P.name}</em>}{t.type === 'once' && !t.date && !log && <em>No date</em>}{t.type === 'once' && t.date && t.date !== date && <em class={late ? 'warn' : ''}>{late ? `Due ${relDay(t.date).toLowerCase()}` : relDay(t.date)}</em>}{t.type === 'habit' && t.paused && <em>Paused</em>}{log?.type === 'fail' && <em class="warn">{w('failed')}</em>}</span></button>
    {rpg && <span class="worth">{log?.type === 'done' ? `+${log.xp}` : D.xp} XP<small><Zap size={11} />{D.energy}</small></span>}
    <Menu label={`More for ${t.title}`} items={[[Pencil, 'Edit', () => edit('task', t)], log ? [Undo2, 'Undo', () => act.toggle(t, date)] : !soon && [Skull, w('fail'), () => act.fail(t, date)], t.type === 'habit' && (t.paused ? [Play, 'Resume', () => act.patch(t.id, { paused: false })] : [Pause, 'Pause', () => act.patch(t.id, { paused: true })]), [Trash2, 'Delete', () => act.remove(t)]]} />
  </li>;
}
