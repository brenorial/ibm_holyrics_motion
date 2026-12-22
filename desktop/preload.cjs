const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('motion', {
  theme: fn => ipcRenderer.on('theme', (_, theme) => fn(theme)),
  listen: fn => ipcRenderer.on('lyrics', (_, revision, state) => fn(revision, state)),
  painted: revision => ipcRenderer.send('painted', revision),
  pulse: () => ipcRenderer.send('pulse'),
  fail: () => ipcRenderer.send('failed')
})
