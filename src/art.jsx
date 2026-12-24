// Original artwork, drawn in code so the app needs no image files.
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
const Sign = ({ x, y, c, d, h = 96 }) => <g><rect x={x} y={y} width="34" height={h} rx="3" fill="#0b0820" stroke={c} stroke-width="2.5" /><rect x={x - 12} y={y - 12} width="58" height={h + 24} fill={c} opacity=".13" /><path d={d} transform={`translate(${x + 7} ${y + 12})`} stroke={c} stroke-width="3" fill="none" stroke-linecap="square" /></g>;
let cityCache;
export function City() { // Neon Ward: rooftop over a rainy city, with a lone figure
  cityCache ??= <svg class="city" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0c0a26" /><stop offset=".5" stop-color="#3a1a63" /><stop offset=".82" stop-color="#c13a86" /><stop offset="1" stop-color="#ff9a76" /></linearGradient>
      <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e0469a" stop-opacity="0" /><stop offset="1" stop-color="#e0469a" stop-opacity=".45" /></linearGradient>
      <radialGradient id="moon"><stop offset=".6" stop-color="#ffe6d8" /><stop offset="1" stop-color="#ffb3a6" /></radialGradient>
    </defs>
    <rect width="1200" height="520" fill="url(#sky)" />
    <circle cx="790" cy="190" r="150" fill="#ff8fb0" opacity=".14" /><circle cx="790" cy="190" r="112" fill="url(#moon)" />
    <path d="M640 224h190M700 246h210M675 165h90" stroke="#a63a86" stroke-width="7" stroke-linecap="round" opacity=".55" />
    <g>{blocks(77, 20, 440, 120, 260, 62, '#4b2272', ['#ff9ac2', '#ffd29a'], .16)}</g>
    <rect y="250" width="1200" height="200" fill="url(#fog)" />
    <g>{blocks(1312, 15, 480, 110, 290, 88, '#231045', ['#58e1ff', '#ff6fb5', '#ffd36b'], .26)}</g>
    <Sign x={214} y={228} c="#4fe3ff" d="M0 0h20M10 0v18M0 18h20M0 32h20v16H0zM0 60h20M0 72h20" />
    <Sign x={560} y={170} c="#ff5fae" d="M0 0h20v14H0zM10 14v14M0 28h20M2 42l16 16M18 42 2 58" h={82} />
    <Sign x={1064} y={214} c="#ffd34d" d="M0 6h20M10 0v22M2 22h16M0 36h20M4 48v14h12V48M10 62v14" h={104} />
    <path d="M330 120q210 70 430 10t460 40" stroke="#120930" stroke-width="3" fill="none" /><path d="M-10 160q240 60 520 0" stroke="#120930" stroke-width="2" fill="none" />
    <path d="M0 520v-62h1200v62z" fill="#0b0720" /><path d="M0 458h1200" stroke="#ff5fae" stroke-width="2" opacity=".7" />
    <path d="M60 458v-46h86v46zM76 412v-14h54v14zM1010 458v-34h120v34z" fill="#0b0720" />
    {/* figure seen from behind, coat and hair in the wind */}
    <g transform="translate(712 206)">
      <path d="M-4 252 6 150q2-44 34-54h28q34 8 38 54l6 40q40 26 62 14-14 26-50 24l-16-6-4 30H70l-8-46-10 46z" fill="#0d0822" />
      <path d="M22 252h26l6-60 10 60h26l-4-80H26z" fill="#070414" />
      <path d="M38 96q-4-14 2-22h28q6 10 2 22l-14 8z" fill="#150c30" />
      <path d="M22 54q-6-44 32-48 36-2 36 36l24 2-20 10 26 12-30 2 14 18-28-10q-12 12-34 6L20 92l6-16-22 4 16-14-16-10z" fill="#1a1040" />
      <path d="M88 24q8 12 6 26l22-4-18 12 22 14-28-2" fill="none" stroke="#ff7dbb" stroke-width="2.5" />
      <path d="M40 98q-28 8-32 52L-2 250M68 98q32 8 36 52l6 40q40 26 62 14" fill="none" stroke="#ff7dbb" stroke-width="2.5" />
      <path d="M54 118v60M40 132l14 12 14-12" stroke="#4fe3ff" stroke-width="3" fill="none" />
    </g>
  </svg>;
  return cityCache;
}

const HAIR = [
  { hair: '#e94f9b', shade: '#a92a78', visor: '#54e4ff', coat: '#2a2358', skin: '#ffd9c7' },
  { hair: '#58d9ee', shade: '#2a8fb8', visor: '#ffd84d', coat: '#4a1f4f', skin: '#e2a47f' },
  { hair: '#f3efff', shade: '#b5a6e6', visor: '#ff5fae', coat: '#1f3350', skin: '#a9694c' },
  { hair: '#3a2f6b', shade: '#231b48', visor: '#7dffb8', coat: '#5a2438', skin: '#ffe2d2' },
];
export const AVATARS = HAIR.length;
export function Portrait({ n = 0 }) {
  const c = HAIR[n % HAIR.length], long = n % 2 === 1;
  return <svg viewBox="0 0 200 200" class="portrait" aria-hidden="true">
    <defs><linearGradient id={'pb' + n} x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5a2a8f" /><stop offset="1" stop-color="#170e3a" /></linearGradient></defs>
    <rect width="200" height="200" fill={`url(#pb${n})`} /><path d="M0 150 200 60v26L0 176z" fill={c.visor} opacity=".2" />
    {long && <path d="M46 92q-18 60-10 108h128q10-50-10-108z" fill={c.shade} />}
    <path d="M20 200q6-42 56-50h48q50 8 56 50z" fill={c.coat} />
    <path d="M82 128h36v26l-18 16-18-16z" fill={c.skin} /><path d="M82 140q18 16 36 0v8l-18 16-18-16z" fill="#000" opacity=".18" />
    <path d="M58 74q0-34 42-34t42 34q2 34-14 50-14 16-28 20-14-4-28-20-16-16-14-50z" fill={c.skin} />
    <path d="M96 122q6 4 12 0" stroke="#7a2f3c" stroke-width="2.6" fill="none" stroke-linecap="round" /><path d="m101 106-3 6h4" stroke="#000" stroke-opacity=".3" stroke-width="2" fill="none" />
    <path d="M52 84h96l-6 18q-20 4-34 0l-8-6-8 6q-16 4-34 0z" fill="#120b2c" /><path d="M58 88h84l-4 10q-18 3-30 0l-8-6-8 6q-14 3-30 0z" fill={c.visor} /><path d="m66 89 14 0-8 10h-6zM112 89h8l-6 10h-6z" fill="#fff" opacity=".75" />
    <path d="M46 98q-10-66 54-72 62 2 56 70l-10-22-4 12-14-26-6 20-18-26-8 28-16-20-6 24-12-12-6 24z" fill={c.hair} />
    <path d="M100 26q-60 0-54 72l4-6q0-46 50-66zM128 36l22-14-8 22 20-4-14 18z" fill={c.shade} />
    <path d="M62 52q16-18 38-18" stroke="#fff" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round" />
    <path d="M62 152 74 200M138 152l-12 48" stroke={c.visor} stroke-width="3" /><path d="M64 150q36 26 72 0l8 14q-44 30-88 0z" fill="#120b2c" />
    <circle cx="149" cy="104" r="7" fill="#120b2c" stroke={c.visor} stroke-width="3" />
  </svg>;
}

export const BOSSES = [
  { name: 'The Procrastinator', line: '“Tomorrow sounds better, doesn’t it?”' },
  { name: 'Doomscroll', line: '“Just one more. Then one more.”' },
  { name: 'The Overthinker', line: '“But what if it goes wrong?”' },
  { name: 'Burnout', line: '“Rest is for people who finished.”' },
];
export function BossArt({ n = 0, hurt = 0 }) {
  const c = ['#ff4f6d', '#4fe3ff', '#ffd34d', '#ff8a3d'][n % 4];
  const horns = ['M52 70Q20 40 34 6q18 34 50 42zM148 70q32-30 18-64-18 34-50 42z', 'M60 56 40 14l36 28zM140 56l20-42-36 28zM100 42 92 4h16z', 'M50 80Q4 76 10 30q18 28 52 26zM150 80q46-4 40-50-18 28-52 26z', 'M56 60Q60 26 44 2q34 14 38 44zM100 46Q86 22 100 0q14 22 0 46zM144 60q-4-34 12-58-34 14-38 44z'][n % 4];
  const eyes = ['M58 92l34 12-6 14-26-6zM142 92l-34 12 6 14 26-6z', 'M56 92h34v18H56zM110 92h34v18h-34z', 'M100 76a16 12 0 1 0 .1 0zM68 104a11 8 0 1 0 .1 0zM132 104a11 8 0 1 0 .1 0z', 'M56 100l18-14 18 20-18 10zM144 100l-18-14-18 20 18 10z'][n % 4];
  return <svg viewBox="0 0 200 200" class="bossart" aria-hidden="true">
    <circle cx="100" cy="104" r="86" fill={c} opacity=".12" /><circle cx="100" cy="104" r="96" fill="none" stroke={c} stroke-opacity=".35" stroke-dasharray="3 9" stroke-width="3" />
    <path d={horns} fill="#1a1036" stroke={c} stroke-width="3" stroke-linejoin="round" />
    <path d="M46 74q54-42 108 0l6 44-22 48-38 24-38-24-22-48z" fill="#1a1036" stroke={c} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M100 48v28M72 62l10 18M128 62l-10 18" stroke={c} stroke-width="3" opacity=".6" /><path d={eyes} fill={c} />
    <path d="M62 138h76l-10 26-28 14-28-14z" fill="#07040f" stroke={c} stroke-width="2.5" /><path d="m66 139 8 13 8-13 9 13 9-13 9 13 9-13 8 13 8-13z" fill={c} />
    {hurt > .33 && <path d="m128 56-10 24 14 10-12 26" stroke="#fff" stroke-width="3" fill="none" />}{hurt > .66 && <path d="m64 120 16 12-6 18 14 12" stroke="#fff" stroke-width="3" fill="none" />}
  </svg>;
}
export const Logo = () => <svg viewBox="0 0 64 64" class="logo" aria-hidden="true"><rect x="10" y="20" width="32" height="34" rx="8" fill="currentColor" opacity=".38" transform="rotate(-10 26 37)" /><rect x="21" y="10" width="34" height="40" rx="9" fill="currentColor" /><path d="m30 30 6 7 11-14" fill="none" stroke="var(--logo-ink)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" /></svg>;
