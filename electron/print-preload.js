const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getPrintData: (dataPath) => ipcRenderer.invoke('get-print-data', dataPath),
  printReady: () => ipcRenderer.send('print-ready'),
  readImageAsDataUrl: (filePath) => ipcRenderer.invoke('read-image-as-data-url', filePath),
});
