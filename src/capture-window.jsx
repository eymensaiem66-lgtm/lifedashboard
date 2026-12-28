// The small quick-add window that opens from anywhere on Windows
import { render } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useState } from 'preact/hooks';
import '@fontsource-variable/geist'; import './styles/base.css'; import './styles/glass.css'; import './styles/capture.css';
import { CaptureBox } from './pages/capture.jsx';
import { todayKey } from './dates.js';
import { wordsFor } from './words.js';
import { Store, pref } from './store.js';
const projects = () => Object.values(new Store(pref.get('scope', 'guest')).items).filter((i) => i.k === 'project' && !i.d);
document.documentElement.dataset.skin = 'tide'; document.documentElement.dataset.family = 'glass';
function Win() { const [k, setK] = useState(0), list = useMemo(projects, [k]); useEffect(() => { const f = () => setK((n) => n + 1); addEventListener('focus', f); return () => removeEventListener('focus', f); }, []);
  useLayoutEffect(() => { document.querySelector('.capture input')?.focus(); }, [k]); // browsers only honour autofocus once per page
  return <CaptureBox key={k} projects={list} today={todayKey()} w={wordsFor('glass')} onEscape={() => window.acrion.closeCapture()} onSave={(p, text) => window.acrion.capture(text)} />; }
render(<Win />, document.getElementById('app'));
