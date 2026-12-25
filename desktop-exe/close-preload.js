const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('closeDlg', { answer: (v) => ipcRenderer.send('close-dialog:answer', v) });
