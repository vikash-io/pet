const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('mochi', {
  pop: () => ipcRenderer.send('pop'),
  restore: () => ipcRenderer.send('restore'),
  grab: () => ipcRenderer.send('grab'),
  drag: (x, y) => ipcRenderer.send('drag', x, y),
  onAction: (fn) => ipcRenderer.on('action', (_, action) => fn(action)),
})
