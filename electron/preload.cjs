const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('lifedeck', { desktop: true, googleSignIn: (config) => ipcRenderer.invoke('google-sign-in', config) });
