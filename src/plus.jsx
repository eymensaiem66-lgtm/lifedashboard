// The pop-out + menu in Glass Noir. It grows out of the button on a big screen and rises from the tab bar on a phone.
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Plus, Pencil, ListChecks, Grid3x3, CalendarPlus, Wallet, Target } from 'lucide-preact';
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export function PlusMenu({ from, w, edit, quick, onClose }) {
  const ref = useRef(), up = !!from.closest('.tabbar'), r = from.getBoundingClientRect(), side = from.closest('.side')?.getBoundingClientRect(), x = side ? side.right - r.left + 2 : 0, h = r.height + 14;
  const items = [[Pencil, 'Just type it', quick], [ListChecks, w('Task'), () => edit('task')], [Grid3x3, w('habit'), () => edit('task', { type: 'habit' })], [CalendarPlus, 'Event', () => edit('event')], [Wallet, 'Spending', () => edit('money')], [Target, cap(w('goal')), () => edit('goal')]];
  useLayoutEffect(() => {
    const el = ref.current, bs = [...el.querySelectorAll('li button')]; bs[0].focus({ preventScroll: true });
    const key = (e) => { const i = bs.indexOf(document.activeElement); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); onClose(); from.focus(); } const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); bs[(i + d + bs.length) % bs.length].focus(); } };
    const out = (e) => { if (!el.contains(e.target) && !from.contains(e.target)) onClose(); };
    addEventListener('keydown', key); addEventListener('pointerdown', out); addEventListener('resize', onClose); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out); removeEventListener('resize', onClose); };
  }, []);
  return <div class={up ? 'fly up' : 'fly'} ref={ref} style={up ? undefined : { left: `${r.left - 7}px`, top: `${r.top - 7}px` }}>
    {!up && <><div class="neck" style={{ width: `${x + 8}px`, height: `${h}px` }}><button type="button" class="plusbtn" style={{ width: `${r.width}px`, height: `${r.height}px` }} tabIndex={-1} aria-label="Close menu" onClick={onClose}><Plus size={22} /></button></div><div class="curve" style={{ left: `${x + 7 - 26}px`, top: `${h - .5}px` }} /></>}
    <ul role="menu" aria-label="Add" style={up ? undefined : { left: `${x + 7}px` }}>{items.map(([I, t, f]) => <li key={t} role="none"><button type="button" role="menuitem" onClick={() => { onClose(); f(); }}><I size={21} />{t}</button></li>)}</ul></div>;
}
