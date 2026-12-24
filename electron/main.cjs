const { app, BrowserWindow, protocol, shell, ipcMain, session, screen, Menu, Tray, globalShortcut, nativeImage, net, Notification } = require('electron');
const path = require('node:path'), fs = require('node:fs'), http = require('node:http'), crypto = require('node:crypto');
const DIST = path.join(__dirname, '..', 'dist'), AUTH = path.join(__dirname, 'auth', 'auth.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://*.googleapis.com; object-src 'none'; base-uri 'none'; frame-src 'none'";
let win, tray, capture, quitting = false, shortcutFailed = false;
const ICON = path.join(__dirname, '..', 'build', 'icon.png'), HOTKEY = 'CommandOrControl+Shift+Space';
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const APP_ID = 'app.acrion.os';
app.setAppUserModelId(APP_ID);
const appData = process.env.ACRION_APPDATA || app.getPath('appData'), DATA = path.join(appData, 'ACRION OS'); // ACRION_APPDATA is used by tests
app.setPath('userData', DATA);
// The app used to be called LifeDeck. Copy its saved data across once; the original is left where it was.
// The internal address stays app://lifedeck because Chromium files saved data under it.
function bringOldData() {
  const old = path.join(appData, 'LifeDeck');
  try {
    if (fs.existsSync(path.join(DATA, 'Local Storage')) || !fs.existsSync(path.join(old, 'Local Storage'))) return;
    for (const d of ['Local Storage', 'IndexedDB', 'window.json']) if (fs.existsSync(path.join(old, d))) fs.cpSync(path.join(old, d), path.join(DATA, d), { recursive: true, filter: (f) => path.basename(f) !== 'LOCK' });
  } catch (e) { console.error('Could not copy data from LifeDeck:', e.message); }
}

const boundsFile = () => path.join(app.getPath('userData'), 'window.json');
function savedBounds() {
  try { const b = JSON.parse(fs.readFileSync(boundsFile(), 'utf8')); if (screen.getAllDisplays().some((d) => b.x < d.bounds.x + d.bounds.width - 80 && b.x + b.width > d.bounds.x + 80 && b.y >= d.bounds.y - 10 && b.y < d.bounds.y + d.bounds.height - 60)) return b; } catch { /* first run */ }
  return { width: 1360, height: 880 };
}
// Choices that belong to this PC, not to the person's data
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const settings = { tray: true, login: false, shortcut: true, told: false };
function loadSettings() { try { Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); } catch { /* first run */ } }
function saveSettings() { try { fs.writeFileSync(settingsFile(), JSON.stringify(settings)); } catch (e) { console.error('Could not save settings:', e.message); } }
function applyLogin() { if (process.platform === 'win32' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: settings.login, path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath, args: ['--hidden'] }); }
function applyShortcut() { globalShortcut.unregister(HOTKEY); shortcutFailed = settings.shortcut && !globalShortcut.register(HOTKEY, openCapture); }
function applyTray() {
  if (settings.tray && !tray) {
    try { tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16, quality: 'best' })); } catch { return; }
    tray.setToolTip('ACRION OS'); tray.on('click', showMain);
    tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open ACRION OS', click: showMain }, { label: 'Quick add', click: openCapture }, { type: 'separator' }, { label: 'Quit', click: () => { quitting = true; app.quit(); } }]));
  } else if (!settings.tray && tray) { tray.destroy(); tray = null; }
}
function showMain() { if (!win || win.isDestroyed()) return open(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function openCapture() {
  if (capture && !capture.isDestroyed()) { if (capture.isVisible()) return capture.hide(); } else {
    capture = new BrowserWindow({ width: 660, height: 196, show: false, frame: false, transparent: true, resizable: false, maximizable: false, skipTaskbar: true, alwaysOnTop: true, title: 'Quick add', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
    capture.on('blur', () => capture.hide()); capture.on('close', (e) => { if (!quitting) { e.preventDefault(); capture.hide(); } }); capture.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'Escape') { e.preventDefault(); capture.hide(); } }); guard(capture); capture.loadURL('app://lifedeck/capture.html');
  }
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea; capture.setPosition(Math.round(d.x + (d.width - 660) / 2), Math.round(d.y + d.height * .24));
  const go = () => { capture.show(); capture.moveTop(); capture.focus(); capture.webContents.focus(); }; if (capture.webContents.isLoading()) capture.webContents.once('did-finish-load', go); else go();
}
function guard(w) {
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://lifedeck/')) e.preventDefault(); });
}
// Calendar links can only be read here, because calendar sites don't let web pages fetch them
async function fetchCalendar(raw) {
  let u; try { u = new URL(String(raw)); } catch { throw new Error('That link isn’t valid.'); }
  if (u.protocol !== 'https:') throw new Error('Paste the full link, starting with https.');
  let r; try { r = await net.fetch(u.href, { signal: AbortSignal.timeout(20000), credentials: 'omit', headers: { accept: 'text/calendar,*/*' } }); } catch { throw new Error('That calendar couldn’t be reached. Check your connection and the link.'); }
  if (!r.ok) throw new Error(r.status === 404 || r.status === 403 ? 'That link didn’t open a calendar. Copy the secret iCal address again.' : `The calendar site answered with an error (${r.status}).`);
  const parts = []; let n = 0; for await (const c of r.body) { n += c.length; if (n > 1e7) throw new Error('That calendar is over 10 MB.'); parts.push(c); }
  return Buffer.concat(parts).toString('utf8');
}

function open(hidden = false) {
  const b = savedBounds();
  win = new BrowserWindow({ ...b, minWidth: 380, minHeight: 560, show: false, backgroundColor: '#1a1020', autoHideMenuBar: true, title: 'ACRION OS', icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.once('ready-to-show', () => { if (hidden && tray) return; if (b.max) win.maximize(); win.show(); });
  win.on('close', () => { try { fs.writeFileSync(boundsFile(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch { /* not important */ }
  });
  win.on('close', (e) => { // with the tray on, closing the window keeps reminders running
    if (quitting || !tray) return; e.preventDefault(); win.hide();
    if (!settings.told) { settings.told = true; saveSettings(); try { new Notification({ title: 'ACRION OS is still running', body: 'Reminders will keep coming. To close it fully, right-click its icon by the clock and choose Quit.', icon: ICON }).show(); } catch { /* no notifications here */ } }
  });
  win.on('session-end', () => { quitting = true; });
  guard(win);
  win.loadURL('app://lifedeck/index.html');
}

// Google blocks sign-in inside app windows, so it happens in the normal browser on a one-time local page.
let cancelLast = null;
function googleSignIn(config) {
  cancelLast?.();
  return new Promise((ok, no) => {
    const state = crypto.randomBytes(24).toString('hex'); let timer;
    const end = (f, v) => { clearTimeout(timer); server.close(); server.closeAllConnections?.(); cancelLast = null; f(v); };
    const server = http.createServer((q, r) => {
      const u = new URL(q.url, 'http://localhost');
      const local = /^localhost:\d+$/.test(q.headers.host || '');
      if (!local) { r.writeHead(403).end(); return; }
      if (q.method === 'GET' && u.pathname === '/' && u.searchParams.get('s') === state) {
        r.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
        r.end(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sign in to ACRION OS</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:17px/1.5 system-ui;background:linear-gradient(130deg,#0c5f7d,#0a2f4e);color:#0b2230}main{background:#eef6f9;padding:36px;border-radius:24px;max-width:380px;text-align:center}h1{margin:0 0 8px;font-size:26px}button{font:600 16px system-ui;margin-top:16px;padding:13px 22px;border:0;border-radius:12px;background:#0c1d29;color:#fff;cursor:pointer}</style><main><h1>Sign in to ACRION OS</h1><p id="msg">Use the Google account you want your data saved to.</p><button id="go">Continue with Google</button></main><script>window.LD=${JSON.stringify({ config, state }).replace(/</g, '\\u003c')}</script><script src="/auth.js"></script>`);
      } else if (q.method === 'GET' && u.pathname === '/auth.js') { r.writeHead(200, { 'content-type': TYPES['.js'] }); r.end(fs.readFileSync(AUTH)); }
      else if (q.method === 'POST' && u.pathname === '/done') {
        let body = ''; q.on('data', (d) => { body += d; if (body.length > 20000) q.destroy(); });
        q.on('end', () => { let v; try { v = JSON.parse(body); } catch { v = {}; } if (v.state !== state || !(v.idToken || v.accessToken)) { r.writeHead(403).end(); return; } r.writeHead(204, { connection: 'close' }).end(() => { end(ok, { idToken: v.idToken, accessToken: v.accessToken }); win?.show(); win?.focus(); }); });
      } else r.writeHead(404).end();
    });
    server.on('error', (e) => end(no, e));
    server.listen(0, 'localhost', () => { shell.openExternal(`http://localhost:${server.address().port}/?s=${state}`); if (process.env.ACRION_TEST) console.log(`AUTH http://localhost:${server.address().port}/?s=${state}`); });
    timer = setTimeout(() => end(no, new Error('Sign-in timed out. Try again.')), 5 * 60000);
    cancelLast = () => end(no, new Error('cancelled'));
  });
}

if (!app.requestSingleInstanceLock() || process.argv.includes('--quit')) app.quit(); // with --quit, the copy already running closes itself
else {
  bringOldData();
  app.on('second-instance', (e, args) => { if (args.includes('--quit')) { quitting = true; app.quit(); } else showMain(); });
  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.whenReady().then(() => {
    if (process.platform !== 'darwin') Menu.setApplicationMenu(app.isPackaged ? null : Menu.getApplicationMenu());
    protocol.handle('app', async (req) => {
      const u = new URL(req.url), file = path.normalize(path.join(DIST, decodeURIComponent(u.pathname)));
      if (u.host !== 'lifedeck' || !file.startsWith(DIST + path.sep)) return new Response('Not found', { status: 404 });
      try { return new Response(await fs.promises.readFile(file), { headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-security-policy': CSP } }); } catch { return new Response('Not found', { status: 404 }); }
    });
    session.defaultSession.setPermissionRequestHandler((wc, p, cb) => cb(p === 'notifications' || p === 'clipboard-sanitized-write'));
    ipcMain.handle('google-sign-in', (e, config) => { if (!e.senderFrame.url.startsWith('app://lifedeck/')) throw new Error('Blocked'); return googleSignIn(config); });
    const ours = (e) => { if (!e.senderFrame?.url.startsWith('app://lifedeck/')) throw new Error('Blocked'); };
    ipcMain.handle('settings', (e, change) => { ours(e); if (change) { for (const k of ['tray', 'login', 'shortcut']) if (typeof change[k] === 'boolean') settings[k] = change[k]; saveSettings(); applyTray(); applyLogin(); applyShortcut(); } return { ...settings, shortcutFailed }; });
    ipcMain.handle('fetch-calendar', (e, url) => { ours(e); return fetchCalendar(url).then((text) => ({ text }), (x) => ({ error: x.message })); });
    ipcMain.on('capture', (e, text) => { ours(e); capture?.hide(); if (typeof text === 'string' && win && !win.isDestroyed()) win.webContents.send('capture', text.slice(0, 300)); });
    ipcMain.on('close-capture', (e) => { ours(e); capture?.hide(); }); ipcMain.on('show', (e) => { ours(e); showMain(); });
    loadSettings(); applyTray(); applyShortcut();
    open(process.argv.includes('--hidden'));
    if (process.platform === 'win32' && app.isPackaged) { // lets Windows show our name and icon on reminders
      const link = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'ACRION OS.lnk');
      try { if (fs.existsSync(link) && shell.readShortcutLink(link).appUserModelId !== APP_ID) shell.writeShortcutLink(link, 'update', { target: process.execPath, appUserModelId: APP_ID }); } catch { /* reminders still work */ }
    }
    app.on('activate', () => { showMain(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin' && (!tray || quitting)) app.quit(); });
}
