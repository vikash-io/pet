const { app, BrowserWindow, ipcMain, screen } = require('electron')
const path = require('node:path')

// The resting spot stays fixed while this one transparent window temporarily
// makes just enough room for the dropdown, on whichever side has space.
const width = 326,
  height = 204
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
let cat,
  spot,
  grab,
  expanded = false

function layout() {
  const area = screen.getDisplayMatching(spot).workArea
  const right = area.x + area.width
  const bottom = area.y + area.height
  spot.x = clamp(spot.x, area.x, right - width)
  spot.y = clamp(spot.y, area.y, bottom - height)
  const bounds = { ...spot }
  const left = spot.x + width / 2 > area.x + area.width / 2
  if (expanded) {
    bounds.width = Math.min(area.width, 568)
    bounds.height = Math.min(area.height, 394)
    bounds.x = clamp(left ? spot.x + width - bounds.width : spot.x, area.x, right - bounds.width)
    bounds.y = clamp(spot.y + height - bounds.height, area.y, bottom - bounds.height)
  }
  cat.setBounds(bounds, false)
  cat.webContents.send('layout', { x: spot.x - bounds.x, y: spot.y - bounds.y, left })
}

async function start() {
  const area = screen.getPrimaryDisplay().workArea
  spot = { width, height, x: area.x + area.width - width - 24, y: area.y + area.height - height - 16 }
  cat = new BrowserWindow({
    ...spot,
    title: 'Mochi',
    show: false,
    transparent: true,
    frame: false,
    resizable: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    fullscreenable: false,
    maximizable: false,
    icon: path.join(__dirname, '../app/assets/hero.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  cat.removeMenu()
  cat.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  cat.webContents.on('will-navigate', (e) => e.preventDefault())
  cat.on('closed', () => app.quit())
  screen.on('display-removed', layout)
  screen.on('display-metrics-changed', layout)
  ipcMain.on('dropdown', (event, open) => {
    if (event.sender !== cat.webContents || expanded === open) return
    expanded = Boolean(open)
    layout()
  })
  ipcMain.on('grab', (event) => {
    if (event.sender === cat.webContents) grab = { ...spot }
  })
  ipcMain.on('drag', (event, dx, dy) => {
    if (!grab || event.sender !== cat.webContents || ![dx, dy].every(Number.isFinite)) return
    spot.x = grab.x + Math.round(dx)
    spot.y = grab.y + Math.round(dy)
    layout()
  })
  ipcMain.on('quit', (event) => {
    if (event.sender === cat.webContents) app.quit()
  })
  await cat.loadFile(path.join(__dirname, '../app/index.html'))
  layout()
  cat.show()
  const bringBack = () => {
    cat.show()
    cat.focus()
  }
  app.on('activate', bringBack)
  app.on('second-instance', bringBack)
}
if (app.requestSingleInstanceLock()) app.whenReady().then(start)
else app.quit()
