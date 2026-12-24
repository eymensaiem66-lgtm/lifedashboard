// Original artwork, drawn in code so the app needs no image files.
import GLYPHS from './glyphs.js';
import logo from './assets/logo.png';
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function Room() { // Glass Ember: a sunlit room, out of focus
  return <svg class="scene" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="rw" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7d4b38" /><stop offset=".45" stop-color="#c79a7c" /><stop offset="1" stop-color="#ead8c5" /></linearGradient>
      <linearGradient id="rl" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff6e6" /><stop offset="1" stop-color="#f0d3b2" /></linearGradient>
      <linearGradient id="rs" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a5533f" /><stop offset="1" stop-color="#4f231b" /></linearGradient>
      <filter id="rb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="13" /></filter>
    </defs>
    <rect width="1600" height="1000" fill="url(#rw)" />
    <g filter="url(#rb)">
      <path d="M1130 60h330v620h-330z" fill="url(#rl)" /><path d="M1285 60h14v620h-14zM1130 330h330v12h-330z" fill="#b58867" />
      <path d="M930 1000 1130 690h330l260 310z" fill="#ffe9cb" opacity=".55" />
      <path d="M0 0h210v1000H0z" fill="#3d1f19" /><path d="M210 0h70v1000h-70z" fill="#6d3a2c" />
      <path d="M380 210a120 160 0 0 1 240 0v230H380z" fill="#8c4a39" /><circle cx="500" cy="225" r="62" fill="#e9b184" />
      <rect y="800" width="1600" height="200" fill="#8a5c46" />
      <path d="M330 640q0-90 90-90h430q90 0 90 90v210H330z" fill="url(#rs)" /><path d="M280 700q55-40 100 10v170H280zM890 710q45-50 100-10v180H890z" fill="#7a3528" />
      <path d="M430 590h170v120H430zM650 600h150v110H650z" fill="#d9745a" />
      <path d="M1010 470q70-10 60 70l-14 330h-22l-10-330q-44-20-14-70z" fill="#3b241d" /><path d="M960 330h150l40 150H920z" fill="#ffe3b0" />
      <ellipse cx="1330" cy="850" rx="190" ry="36" fill="#5a3426" />
      <path d="M1500 560q-80-160 0-260 70 110 40 260zM1530 570q50-170 120-190 0 130-90 200zM1480 600h110l-16 170h-78z" fill="#5f6a45" />
    </g>
  </svg>;
}

export function Tide() {
  return <svg class="scene" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="tb" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0c8a94" /><stop offset=".5" stop-color="#33639a" /><stop offset="1" stop-color="#1c7f7a" /></linearGradient>
      <filter id="tf" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="62" /></filter></defs>
    <rect width="1600" height="1000" fill="url(#tb)" />
    <g filter="url(#tf)"><path d="M-80 640q300-230 560-40t520-60 700 90v480H-80z" fill="#0b4a6d" /><circle cx="430" cy="230" r="230" fill="#35c4cb" /><circle cx="1240" cy="260" r="260" fill="#4f7fd0" /><path d="M700 1000q220-330 460-210t520-160v420H700z" fill="#35b38d" /><circle cx="110" cy="900" r="210" fill="#0b2f4f" /></g>
  </svg>;
}

function blocks(seed, n, base, lo, hi, w, fill, lit, chance) {
  const r = rng(seed), out = []; let x = -20;
  for (let i = 0; i < n; i++) {
    const bw = w * (0.6 + r() * 0.9), h = lo + r() * (hi - lo), y = base - h;
    out.push(<path key={i} d={`M${x} ${base}V${y + (r() > .6 ? 18 : 0)}h${bw * .45}V${y}h${bw * .55}V${base}z`} fill={fill} />);
    if (r() > .55) out.push(<path key={'a' + i} d={`M${x + bw * .7} ${y}v-${20 + r() * 40}`} stroke={fill} stroke-width="3" />);
    for (let wy = y + 26; wy < base - 12; wy += 17) for (let wx = x + 9; wx < x + bw - 10; wx += 14)
      if (r() < chance) out.push(<rect key={wx + '-' + wy} x={wx} y={wy} width="7" height="8" fill={lit[Math.floor(r() * lit.length)]} opacity={.35 + r() * .6} />);
    x += bw + r() * 8;
  }
  return out;
}

// Japanese lettering drawn from outlines, so no Japanese font has to ship with the app
export const Kanji = ({ t, x = 0, y = 0, size = 40, down, gap = 1.08, ...r }) => <g transform={`translate(${x} ${y}) scale(${size / 100})`} {...r}>{[...t].map((c, i) => <path key={i} d={GLYPHS[c]} transform={down ? (c === 'ー' ? `translate(12 ${i * 100 * gap}) rotate(90 50 50)` : `translate(0 ${i * 100 * gap})`) : `translate(${i * 100 * gap} 0)`} />)}</g>;
export const KanjiText = ({ t, down, class: c }) => { const n = [...t].length * 108; return <svg class={c} viewBox={down ? `0 0 100 ${n}` : `0 0 ${n} 100`} aria-hidden="true" fill="currentColor"><Kanji t={t} size={100} down={down} /></svg>; };
// ENMA: a split mask with a slit eye. Original to this app.
const MARK = 'M46 8 14 24 6 54l16 30 24 12V66L28 52l18-6zM54 8l32 16 8 30-16 30-24 12V66l18-14-18-6zM50 50l7 9-7 9-7-9z';
export const EnmaMark = ({ class: c }) => <svg class={c} viewBox="0 0 100 100" aria-hidden="true" fill="currentColor"><path d={MARK} /></svg>;
export const Barcode = ({ class: c }) => <svg class={c} viewBox="0 0 120 24" preserveAspectRatio="none" aria-hidden="true" fill="currentColor">{(() => { const r = rng(91), o = []; for (let x = 0; x < 118;) { const w = 1 + Math.floor(r() * 3.4); o.push(<rect key={x} x={x} width={w} height="24" />); x += w + 1 + Math.floor(r() * 3); } return o; })()}</svg>;

let cityCache;
export function City() { // ENMA headquarters: a black tower over a wet street, one figure at the gate
  if (cityCache) return cityCache;
  const slabs = [[430, 196, 74, .55], [505, 128, 70, .8], [576, 62, 128, 1], [705, 120, 66, .8], [772, 208, 82, .55]];
  const r = rng(4242), slits = [];
  for (const [x, y, w] of slabs) for (let k = 0; k < 9; k++) { const h = 20 + r() * 80, sy = y + 24 + r() * (400 - y - 110); slits.push(<rect key={x + '-' + k} x={x + 8 + Math.floor(r() * (w - 16) / 9) * 9} y={sy} width="2" height={h} fill="#ff2b2b" opacity={.18 + r() * .55} />); }
  return cityCache = <svg class="city" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <radialGradient id="cs" cx=".53" cy=".8" r=".75"><stop stop-color="#7a0d10" /><stop offset=".38" stop-color="#2a080a" /><stop offset="1" stop-color="#060304" /></radialGradient>
      <linearGradient id="ct" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#1d1516" /><stop offset=".3" stop-color="#0d090a" /><stop offset="1" stop-color="#050304" /></linearGradient>
      <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff2b2b" stop-opacity="0" /><stop offset="1" stop-color="#ff2b2b" stop-opacity=".75" /></linearGradient>
      <linearGradient id="cw" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5a0c0e" /><stop offset="1" stop-color="#080404" /></linearGradient>
      <filter id="cb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9" /></filter><filter id="cr" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.5 5" /></filter>
    </defs>
    <rect width="1200" height="520" fill="url(#cs)" />
    <g transform="translate(490 -22) scale(3)"><path d={MARK} fill="#ff2b2b" opacity=".35" filter="url(#cb)" /><path d={MARK} fill="#c81a1c" /></g>
    <g opacity=".85">{blocks(77, 15, 430, 60, 190, 84, '#120a0b', ['#ff3a30', '#7a1516'], .1)}</g>
    <path d="M0 330q300-40 640-10t560-20v140H0z" fill="#3a0a0c" opacity=".55" filter="url(#cb)" />
    {slabs.map(([x, y, w, o]) => <g key={x}><path d={`M${x} 430V${y + 22}l14-22h${w - 28}l14 22v408z`} fill="url(#ct)" /><path d={`M${x} 430V${y + 22}l14-22h${w - 28}l14 22v408`} fill="none" stroke="#ff2b2b" stroke-opacity={.3 * o} stroke-width="1.5" />{[.28, .5, .72].map((k) => <path key={k} d={`M${x + w * k} ${y + 8}V430`} stroke="#000" stroke-width="3" />)}</g>)}
    {slits}
    <rect x="616" y="96" width="48" height="196" fill="#070405" stroke="#ff2b2b" stroke-width="1.5" /><Kanji t="閻魔重工" x={625} y={108} size={30} gap={1.45} down fill="#ff3a30" />
    <path d="M430 330h424v100H430z" fill="url(#cg)" /><path d="M590 430v-54l16-16h68l16 16v54z" fill="#ffd9cf" opacity=".9" filter="url(#cb)" /><path d="M598 430v-48l12-12h60l12 12v48z" fill="#ff5a48" />
    <rect y="424" width="1200" height="96" fill="url(#cw)" /><path d="M0 424h1200" stroke="#ff5a48" stroke-width="2.5" />
    <g filter="url(#cr)" opacity=".7"><path d="M604 428h72l14 92H590z" fill="#ff6a55" opacity=".75" />{[90, 250, 880, 1040].map((x) => <rect key={x} x={x} y="432" width="110" height="44" fill="#ff2b2b" opacity=".5" />)}</g>
    {[70, 230, 860, 1020].map((x) => <g key={x}><path d={`M${x} 398h150l-8 26H${x + 8}z`} fill="#ff2b2b" /><Kanji t="立入禁止" x={x + 29} y={401} size={21} fill="#160203" /></g>)}
    {[52, 222, 390, 842, 1012, 1180].map((x) => <path key={x} d={`M${x - 7} 432v-44l7-7 7 7v44z`} fill="#0b0708" stroke="#4a1214" />)}
    <g transform="translate(724 262) scale(.78)">
      <path d="M-4 252 6 150q2-44 34-54h28q34 8 38 54l6 40q40 26 62 14-14 26-50 24l-16-6-4 30H70l-8-46-10 46z" fill="#080506" /><path d="M38 96q-4-14 2-22h28q6 10 2 22l-14 8z" fill="#0d0809" />
      <path d="M22 54q-6-44 32-48 36-2 36 36l24 2-20 10 26 12-30 2 14 18-28-10q-12 12-34 6L20 92l6-16-22 4 16-14-16-10z" fill="#110a0b" />
      <path d="M22 54q-6-44 32-48M40 98q-28 8-32 52L-2 250M20 92l6-16-22 4 16-14-16-10 18-2" fill="none" stroke="#ff4a3d" stroke-width="3" /><path d="M54 118v60M40 132l14 12 14-12" stroke="#ff4a3d" stroke-width="3" fill="none" />
    </g>
  </svg>;
}

const HAIR = [
  { hair: '#c9262b', shade: '#7c1418', visor: '#ffe3d8', coat: '#1c1315', skin: '#f0cdbd' },
  { hair: '#ece3dc', shade: '#a8958e', visor: '#ff2b2b', coat: '#2a1013', skin: '#d8a083' },
  { hair: '#2b2224', shade: '#120c0d', visor: '#ff3a30', coat: '#3a1417', skin: '#9c6248' },
  { hair: '#6b5a58', shade: '#3d3231', visor: '#ffb02e', coat: '#171112', skin: '#f3d8ca' },
];
export const AVATARS = HAIR.length;
export function Portrait({ n = 0 }) {
  const c = HAIR[n % HAIR.length], long = n % 2 === 1;
  return <svg viewBox="0 0 200 200" class="portrait" aria-hidden="true">
    <defs><linearGradient id={'pb' + n} x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5c1013" /><stop offset="1" stop-color="#0c0607" /></linearGradient></defs>
    <rect width="200" height="200" fill={`url(#pb${n})`} /><path d="M0 150 200 60v26L0 176z" fill={c.visor} opacity=".2" />
    {long && <path d="M46 92q-18 60-10 108h128q10-50-10-108z" fill={c.shade} />}
    <path d="M20 200q6-42 56-50h48q50 8 56 50z" fill={c.coat} />
    <path d="M82 128h36v26l-18 16-18-16z" fill={c.skin} /><path d="M82 140q18 16 36 0v8l-18 16-18-16z" fill="#000" opacity=".18" />
    <path d="M58 74q0-34 42-34t42 34q2 34-14 50-14 16-28 20-14-4-28-20-16-16-14-50z" fill={c.skin} />
    <path d="M96 122q6 4 12 0" stroke="#7a2f3c" stroke-width="2.6" fill="none" stroke-linecap="round" /><path d="m101 106-3 6h4" stroke="#000" stroke-opacity=".3" stroke-width="2" fill="none" />
    <path d="M52 84h96l-6 18q-20 4-34 0l-8-6-8 6q-16 4-34 0z" fill="#0a0506" /><path d="M58 88h84l-4 10q-18 3-30 0l-8-6-8 6q-14 3-30 0z" fill={c.visor} /><path d="m66 89 14 0-8 10h-6zM112 89h8l-6 10h-6z" fill="#fff" opacity=".75" />
    <path d="M46 98q-10-66 54-72 62 2 56 70l-10-22-4 12-14-26-6 20-18-26-8 28-16-20-6 24-12-12-6 24z" fill={c.hair} />
    <path d="M100 26q-60 0-54 72l4-6q0-46 50-66zM128 36l22-14-8 22 20-4-14 18z" fill={c.shade} />
    <path d="M62 52q16-18 38-18" stroke="#fff" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round" />
    <path d="M62 152 74 200M138 152l-12 48" stroke={c.visor} stroke-width="3" /><path d="M64 150q36 26 72 0l8 14q-44 30-88 0z" fill="#0a0506" />
    <circle cx="149" cy="104" r="7" fill="#0a0506" stroke={c.visor} stroke-width="3" />
  </svg>;
}

export const BOSSES = [
  { name: 'The Procrastinator', line: '“Tomorrow sounds better, doesn’t it?”' },
  { name: 'Doomscroll', line: '“Just one more. Then one more.”' },
  { name: 'The Overthinker', line: '“But what if it goes wrong?”' },
  { name: 'Burnout', line: '“Rest is for people who finished.”' },
];
export function BossArt({ n = 0, hurt = 0 }) {
  const c = ['#ff2b2b', '#f1e4dc', '#ffb02e', '#ff6a3d'][n % 4];
  const horns = ['M52 70Q20 40 34 6q18 34 50 42zM148 70q32-30 18-64-18 34-50 42z', 'M60 56 40 14l36 28zM140 56l20-42-36 28zM100 42 92 4h16z', 'M50 80Q4 76 10 30q18 28 52 26zM150 80q46-4 40-50-18 28-52 26z', 'M56 60Q60 26 44 2q34 14 38 44zM100 46Q86 22 100 0q14 22 0 46zM144 60q-4-34 12-58-34 14-38 44z'][n % 4];
  const eyes = ['M58 92l34 12-6 14-26-6zM142 92l-34 12 6 14 26-6z', 'M56 92h34v18H56zM110 92h34v18h-34z', 'M100 76a16 12 0 1 0 .1 0zM68 104a11 8 0 1 0 .1 0zM132 104a11 8 0 1 0 .1 0z', 'M56 100l18-14 18 20-18 10zM144 100l-18-14-18 20 18 10z'][n % 4];
  return <svg viewBox="0 0 200 200" class="bossart" aria-hidden="true">
    <circle cx="100" cy="104" r="86" fill={c} opacity=".12" /><circle cx="100" cy="104" r="96" fill="none" stroke={c} stroke-opacity=".35" stroke-dasharray="3 9" stroke-width="3" />
    <path d={horns} fill="#120a0b" stroke={c} stroke-width="3" stroke-linejoin="round" />
    <path d="M46 74q54-42 108 0l6 44-22 48-38 24-38-24-22-48z" fill="#120a0b" stroke={c} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M100 48v28M72 62l10 18M128 62l-10 18" stroke={c} stroke-width="3" opacity=".6" /><path d={eyes} fill={c} />
    <path d="M62 138h76l-10 26-28 14-28-14z" fill="#07040f" stroke={c} stroke-width="2.5" /><path d="m66 139 8 13 8-13 9 13 9-13 9 13 9-13 8 13 8-13z" fill={c} />
    {hurt > .33 && <path d="m128 56-10 24 14 10-12 26" stroke="#fff" stroke-width="3" fill="none" />}{hurt > .66 && <path d="m64 120 16 12-6 18 14 12" stroke="#fff" stroke-width="3" fill="none" />}
  </svg>;
}
export const Logo = () => <img src={logo} class="logo" alt="" />;
