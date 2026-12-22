const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('editor', {
  read: () => ipcRenderer.invoke('theme-read'),
  dirty: () => ipcRenderer.invoke('theme-dirty'),
  control: (action, value) => ipcRenderer.invoke('control', action, value),
  fonts: () => ipcRenderer.invoke('theme-fonts'),
  choose: type => ipcRenderer.invoke('theme-choose', type),
  save: theme => ipcRenderer.invoke('theme-save', theme)
})
