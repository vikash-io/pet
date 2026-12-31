const { app, BrowserWindow, ipcMain, Menu, screen } = require('electron')
const path = require('node:path')

let home,
  cat,
  grab,
  placed = false
const width = 326,
  height = 204
const page = path.join(__dirname, '../app/index.html')

function windowFor(options) {
  const win = new BrowserWindow({
    title: 'Mochi',
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../app/assets/hero.png'),
    ...options,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  win.removeMenu()
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.on('closed', () => app.quit())
  return win
}

function restore(action) {
  cat.hide()
  if (home.isMinimized()) home.restore()
  home.show()
  home.focus()
  home.webContents.send('action', 'show')
  if (action) home.webContents.send('action', action)
}

function catMenu() {
  const care = (label, action) => ({ label, click: () => cat.webContents.send('action', action) })
  const panel = (label, action) => ({ label, click: () => restore(action) })
  Menu.buildFromTemplate([
    panel('Back to desk'),
    { type: 'separator' },
    care('Feed', 'feed'),
    care('Give milk', 'milk'),
    care('Play', 'play'),
    care('Start or stop walk', 'walk'),
    { type: 'separator' },
    panel('Notes', 'notes'),
    panel('To-do', 'todo'),
    panel('Settings', 'settings'),
    { type: 'separator' },
    { label: 'Quit Mochi', click: () => app.quit() },
  ]).popup({ window: cat })
}

function bounds(display) {
  const { x, y, width: w, height: h } = display.workArea
  return { x, y, w: Math.max(1, w - width), h: Math.max(1, h - height) }
}
const unit = (v) => Math.min(1, Math.max(0, v))
function move(area, x, y) {
  if (Number.isFinite(x) && Number.isFinite(y))
    cat.setPosition(Math.round(area.x + unit(x) * area.w), Math.round(area.y + unit(y) * area.h), false)
}
function reposition() {
  const area = bounds(screen.getDisplayMatching(cat.getBounds()))
  const [x, y] = cat.getPosition()
  move(area, (x - area.x) / area.w, (y - area.y) / area.h)
}

async function start() {
  const { workAreaSize } = screen.getPrimaryDisplay()
  home = windowFor({
    width: Math.min(workAreaSize.width, 1080),
    height: Math.min(workAreaSize.height, 735),
    minWidth: 490,
    minHeight: 440,
    backgroundColor: '#f9e3c7',
  })
  cat = windowFor({
    width,
    height,
    transparent: true,
    frame: false,
    resizable: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    fullscreenable: false,
    maximizable: false,
  })
  cat.webContents.on('context-menu', catMenu)
  screen.on('display-removed', reposition)
  screen.on('display-metrics-changed', reposition)
  ipcMain.on('pop', (event) => {
    if (event.sender !== home.webContents) return
    const area = bounds(screen.getDisplayMatching(home.getBounds()))
    if (!placed) {
      move(area, 0.9, 0.96)
      placed = true
    }
    home.hide()
    cat.show()
    cat.webContents.send('action', 'show')
  })
  ipcMain.on('restore', (event) => {
    if (event.sender === cat.webContents) restore()
  })
  ipcMain.on('grab', (event) => {
    if (event.sender === cat.webContents) grab = cat.getPosition()
  })
  ipcMain.on('drag', (event, dx, dy) => {
    if (!grab || event.sender !== cat.webContents || ![dx, dy].every(Number.isFinite)) return
    const area = bounds(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()))
    move(area, (grab[0] + dx - area.x) / area.w, (grab[1] + dy - area.y) / area.h)
  })
  await Promise.all([home.loadFile(page), cat.loadFile(page, { hash: 'float' })])
  home.show()
  app.on('activate', () => restore())
  app.on('second-instance', () => restore())
}

if (app.requestSingleInstanceLock()) app.whenReady().then(start)
else app.quit()
