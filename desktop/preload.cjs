const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('mochi', {
  dropdown: (open) => ipcRenderer.send('dropdown', open),
  onLayout: (fn) => ipcRenderer.on('layout', (_, position) => fn(position)),
  grab: () => ipcRenderer.send('grab'),
  drag: (x, y) => ipcRenderer.send('drag', x, y),
  quit: () => ipcRenderer.send('quit'),
})
