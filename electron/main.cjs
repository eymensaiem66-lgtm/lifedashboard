const { app, BrowserWindow, protocol, shell, ipcMain, session, screen, Menu } = require('electron');
const path = require('node:path'), fs = require('node:fs'), http = require('node:http'), crypto = require('node:crypto');
const DIST = path.join(__dirname, '..', 'dist'), AUTH = path.join(__dirname, 'auth', 'auth.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://*.googleapis.com; object-src 'none'; base-uri 'none'; frame-src 'none'";
let win;
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.setAppUserModelId('app.lifedeck.desktop');
if (process.env.LIFEDECK_DATA) app.setPath('userData', process.env.LIFEDECK_DATA); // used by tests

const boundsFile = () => path.join(app.getPath('userData'), 'window.json');
function savedBounds() {
  try { const b = JSON.parse(fs.readFileSync(boundsFile(), 'utf8')); if (screen.getAllDisplays().some((d) => b.x < d.bounds.x + d.bounds.width - 80 && b.x + b.width > d.bounds.x + 80 && b.y >= d.bounds.y - 10 && b.y < d.bounds.y + d.bounds.height - 60)) return b; } catch { /* first run */ }
  return { width: 1360, height: 880 };
}
function open() {
  const b = savedBounds();
  win = new BrowserWindow({ ...b, minWidth: 380, minHeight: 560, show: false, backgroundColor: '#1a1020', autoHideMenuBar: true, title: 'LifeDeck', icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  if (b.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', () => { try { fs.writeFileSync(boundsFile(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch { /* not important */ } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://lifedeck/')) e.preventDefault(); });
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
        r.end(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sign in to LifeDeck</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:17px/1.5 system-ui;background:linear-gradient(130deg,#7d4b38,#d9b295);color:#231210}main{background:#fbf1ea;padding:36px;border-radius:24px;max-width:380px;text-align:center}h1{margin:0 0 8px;font-size:26px}button{font:600 16px system-ui;margin-top:16px;padding:13px 22px;border:0;border-radius:12px;background:#1f1412;color:#fff;cursor:pointer}</style><main><h1>Sign in to LifeDeck</h1><p id="msg">Use the Google account you want your data saved to.</p><button id="go">Continue with Google</button></main><script>window.LD=${JSON.stringify({ config, state }).replace(/</g, '\\u003c')}</script><script src="/auth.js"></script>`);
      } else if (q.method === 'GET' && u.pathname === '/auth.js') { r.writeHead(200, { 'content-type': TYPES['.js'] }); r.end(fs.readFileSync(AUTH)); }
      else if (q.method === 'POST' && u.pathname === '/done') {
        let body = ''; q.on('data', (d) => { body += d; if (body.length > 20000) q.destroy(); });
        q.on('end', () => { let v; try { v = JSON.parse(body); } catch { v = {}; } if (v.state !== state || !(v.idToken || v.accessToken)) { r.writeHead(403).end(); return; } r.writeHead(204, { connection: 'close' }).end(() => { end(ok, { idToken: v.idToken, accessToken: v.accessToken }); win?.show(); win?.focus(); }); });
      } else r.writeHead(404).end();
    });
    server.on('error', (e) => end(no, e));
    server.listen(0, 'localhost', () => { shell.openExternal(`http://localhost:${server.address().port}/?s=${state}`); if (process.env.LIFEDECK_TEST) console.log(`AUTH http://localhost:${server.address().port}/?s=${state}`); });
    timer = setTimeout(() => end(no, new Error('Sign-in timed out. Try again.')), 5 * 60000);
    cancelLast = () => end(no, new Error('cancelled'));
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    if (process.platform !== 'darwin') Menu.setApplicationMenu(app.isPackaged ? null : Menu.getApplicationMenu());
    protocol.handle('app', async (req) => {
      const u = new URL(req.url), file = path.normalize(path.join(DIST, decodeURIComponent(u.pathname)));
      if (u.host !== 'lifedeck' || !file.startsWith(DIST + path.sep)) return new Response('Not found', { status: 404 });
      try { return new Response(await fs.promises.readFile(file), { headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-security-policy': CSP } }); } catch { return new Response('Not found', { status: 404 }); }
    });
    session.defaultSession.setPermissionRequestHandler((wc, p, cb) => cb(p === 'notifications' || p === 'clipboard-sanitized-write'));
    ipcMain.handle('google-sign-in', (e, config) => { if (!e.senderFrame.url.startsWith('app://lifedeck/')) throw new Error('Blocked'); return googleSignIn(config); });
    open();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) open(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
