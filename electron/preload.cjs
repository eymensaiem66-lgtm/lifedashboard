const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('acrion', {
  desktop: true,
  googleSignIn: (config) => ipcRenderer.invoke('google-sign-in', config),
  fetchCalendar: async (url) => { const r = await ipcRenderer.invoke('fetch-calendar', url); if (r.error) throw new Error(r.error); return r.text; },
  settings: (change) => ipcRenderer.invoke('settings', change),
  capture: (text) => ipcRenderer.send('capture', text),
  closeCapture: () => ipcRenderer.send('close-capture'),
  onCapture: (f) => { const h = (e, text) => f(text); ipcRenderer.on('capture', h); return () => ipcRenderer.removeListener('capture', h); },
  show: () => ipcRenderer.send('show'),
});
