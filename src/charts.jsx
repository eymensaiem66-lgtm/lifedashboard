import { useState } from 'preact/hooks';
import { STATS } from './game.js';
export const colorOf = (s) => `var(--c${STATS.indexOf(s) + 1})`;

export function Roll({ value, prefix = '', suffix = '' }) { // digits that spin into place
  const s = value.toLocaleString('en-US', { maximumFractionDigits: 1 });
  return <span class="roll" role="text" aria-label={prefix + s + suffix}>{prefix}{[...s].map((c, i) => /\d/.test(c)
    ? <span class="dig" key={s.length - i} aria-hidden="true"><i style={{ '--d': +c, '--w': i }}>{'0123456789'.split('').map((n) => <b key={n}>{n}</b>)}</i></span>
    : <span key={'c' + (s.length - i)} aria-hidden="true">{c}</span>)}{suffix}</span>;
}
export function Ring({ pct, size = 150, children, label }) {
  const r = 44, c = 2 * Math.PI * r;
  return <div class="ring" style={{ width: `${size}px` }} role="img" aria-label={label}><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={r} class="ring-bg" /><circle cx="50" cy="50" r={r} class="ring-fg" stroke-dasharray={c} style={{ '--off': c * (1 - Math.min(1, pct)), '--len': c }} /></svg><div class="ring-in">{children}</div></div>;
}
export function Spark({ data }) {
  const m = Math.max(1, ...data), n = data.length - 1, pt = data.map((v, i) => [2 + i / n * 92, 26 - v / m * 22]);
  return <svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d={'M' + pt.map((p) => p.join(' ')).join('L')} vector-effect="non-scaling-stroke" /></svg>;
}
// One series of bars over time, with hover, focus and touch read-outs
export function Bars({ data, unit, empty }) {
  const [at, setAt] = useState(null);
  const peak = Math.max(...data.map((d) => d.v)), step = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 25000, 50000, 100000].find((s) => s * 4 >= peak) || Math.ceil(peak / 4), top = step * Math.max(2, Math.ceil(peak / step));
  const every = Math.ceil(data.length / 7), last = data.length - 1;
  return <div class="bars" onPointerLeave={() => setAt(null)}>
    <div class="grid" aria-hidden="true">{Array.from({ length: top / step + 1 }, (_, i) => <span key={i} style={{ bottom: `${i * step / top * 100}%` }}><em>{(i * step).toLocaleString()}</em></span>)}</div>
    <div class="cols" style={{ gap: data.length > 40 ? '1px' : '2px' }}>{data.map((d, i) => <div key={d.key} class={'col' + (at === i ? ' on' : '') + (i === last ? ' now' : '')} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
      <i style={{ height: `${d.v / top * 100}%`, '--i': i / data.length }} />{((last - i) % every === 0) && <small>{d.short}</small>}</div>)}</div>
    {at != null && <div class="tip" style={{ left: `clamp(60px, ${(at + .5) / data.length * 100}%, calc(100% - 60px))` }}><b>{data[at].v.toLocaleString()} {unit}</b>{data[at].label}</div>}
    {!peak && <p class="nodata">{empty}</p>}
    <table class="sr"><caption>{unit} over time</caption><tbody>{data.map((d) => <tr key={d.key}><th>{d.label}</th><td>{d.v}</td></tr>)}</tbody></table>
  </div>;
}
export function Donut({ parts, total, label }) {
  const [on, setOn] = useState(null); const r = 40, c = 2 * Math.PI * r; let off = 0;
  const shown = parts.filter((p) => p.v > 0), sum = shown.reduce((n, p) => n + p.v, 0);
  return <div class="donut"><div class="donut-ring"><svg viewBox="0 0 100 100" role="img" aria-label={label}><circle cx="50" cy="50" r={r} class="ring-bg" />
    {shown.map((p) => { const len = p.v / sum * c, gap = shown.length > 1 ? 1.6 : 0, el = <circle key={p.name} cx="50" cy="50" r={r} fill="none" stroke={p.color} stroke-width={on === p.name ? 13 : 10} stroke-dasharray={`${Math.max(.5, len - gap)} ${c}`} stroke-dashoffset={-off} transform="rotate(-90 50 50)" onPointerEnter={() => setOn(p.name)} onPointerLeave={() => setOn(null)} />; off += len; return el; })}</svg>
    <div class="ring-in"><b>{(on ? shown.find((p) => p.name === on)?.v ?? 0 : total).toLocaleString()}</b><span>{on || label}</span></div></div>
    <ul class="legend">{parts.map((p) => <li key={p.name} class={on === p.name ? 'on' : ''}><i style={{ background: p.color }} />{p.name}<b>{p.v.toLocaleString()}</b></li>)}</ul></div>;
}
export function Radar({ parts }) {
  const m = Math.max(50, ...parts.map((p) => p.v)), at = (i, r) => { const a = i / parts.length * 2 * Math.PI - Math.PI / 2; return [110 + Math.cos(a) * r, 100 + Math.sin(a) * r]; };
  const poly = (f) => parts.map((p, i) => at(i, f(p)).map((n) => n.toFixed(1)).join(',')).join(' ');
  return <svg class="radar" viewBox="0 0 220 200" role="img" aria-label={parts.map((p) => `${p.name} ${p.v}`).join(', ')}>
    {[.33, .66, 1].map((k) => <polygon key={k} points={poly(() => 70 * k)} class="web" />)}{parts.map((p, i) => <line key={i} x1="110" y1="100" x2={at(i, 70)[0]} y2={at(i, 70)[1]} class="web" />)}
    <polygon points={poly((p) => 5 + 65 * p.v / m)} class="shape" />{parts.map((p, i) => { const [x, y] = at(i, 5 + 65 * p.v / m), [a, b] = at(i, 85); return <g key={p.name}><circle cx={x} cy={y} r="4" class="dot" /><text x={a} y={b + 4} text-anchor={Math.abs(a - 110) < 5 ? 'middle' : a > 110 ? 'start' : 'end'} dx={Math.abs(a - 110) < 5 ? 0 : a > 110 ? -12 : 12}>{p.name}</text></g>; })}
  </svg>;
}
