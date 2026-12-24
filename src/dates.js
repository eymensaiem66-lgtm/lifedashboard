// All dates are local-calendar keys: 'YYYY-MM-DD'.
const p = (n) => String(n).padStart(2, '0');
export const keyOf = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
export const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const todayKey = () => keyOf(new Date());
export const weekday = (k) => parseKey(k).getDay(); // 0 = Sunday
export const weekOf = (k) => { const s = addDays(k, -((weekday(k) + 6) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };
export const range = (end, n) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
export const fmt = (k, o = { day: 'numeric', month: 'short' }) => parseKey(k).toLocaleDateString(undefined, o);
export const relDay = (k, t = todayKey()) => k === t ? 'Today' : k === addDays(t, 1) ? 'Tomorrow' : k === addDays(t, -1) ? 'Yesterday' : fmt(k, { weekday: 'short', day: 'numeric', month: 'short' });
export const hhmm = (d = new Date()) => `${p(d.getHours())}:${p(d.getMinutes())}`;
