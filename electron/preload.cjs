const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('acrion', { desktop: true, googleSignIn: (config) => ipcRenderer.invoke('google-sign-in', config) });
