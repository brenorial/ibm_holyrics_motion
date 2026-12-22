const { app, BrowserWindow, ipcMain, Menu, nativeImage, screen, Tray, powerMonitor } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { Output, selectScreen, sameBounds, lyrics } = require('./output.js')
const testing = process.argv.includes('--check')
app.setName('Holyrics Motion')
app.setPath('userData', path.join(app.getPath('appData'), testing ? 'Holyrics Motion Check' : 'Holyrics Motion'))
if (!app.requestSingleInstanceLock()) app.quit()
else app.whenReady().then(start).catch(fatal)

let win, tray
function fatal(error) {
  if (testing && error instanceof Error) console.error(error.message)
  if (win && !win.isDestroyed()) win.hide()
  console.error('Projeção encerrada por segurança.')
  app.exit(1)
}
process.on('uncaughtException', fatal)
process.on('unhandledRejection', fatal)
process.on('disconnect', () => app.exit())
app.on('before-quit', () => win?.hide())

function icon() {
  const pixels = Buffer.alloc(32 * 32 * 4)
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const bar = Math.abs(x - 15.5) < 2 || Math.abs(Math.abs(x - 15.5) - 7) < 2
    const height = Math.abs(x - 15.5) < 2 ? 11 : 6
    if (bar && Math.abs(y - 15.5) < height) pixels.writeUInt32LE(0xff74efc6, 4 * (y * 32 + x))
  }
  return nativeImage.createFromBitmap(pixels, { width: 32, height: 32 })
}

async function start() {
  const file = path.join(app.getPath('userData'), 'monitor.json')
  let id, enabled = false, generation = 0, pulse = 0, status = 'Desativada'
  try { id = JSON.parse(fs.readFileSync(file, 'utf8')).id } catch { id = undefined }
  const target = () => selectScreen(screen.getAllDisplays(), screen.getPrimaryDisplay(), id)
  win = new BrowserWindow({
    show: false, frame: false, thickFrame: false, focusable: false, skipTaskbar: true, hasShadow: false,
    movable: false, minimizable: false, maximizable: false, backgroundColor: '#17132b',
    webPreferences: {
      offscreen: testing && process.argv.includes('--video'),
      preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true,
      nodeIntegration: false, backgroundThrottling: false
    }
  })
  win.setIgnoreMouseEvents(true)
  win.setMenu(null)
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', event => event.preventDefault())
  win.webContents.on('render-process-gone', fatal)
  win.on('unresponsive', fatal)
  win.on('closed', () => app.exit())
  const valid = () => {
    const display = target()
    return enabled && display && sameBounds(win.getBounds(), display.bounds) && Date.now() - pulse < 1500
  }
  const send = (revision, state) => win.webContents.send('lyrics', revision, state)
  const output = new Output(win, valid, send)
  ipcMain.on('pulse', e => { if (e.sender === win.webContents) pulse = Date.now() })
  ipcMain.on('failed', fatal)
  ipcMain.on('painted', (e, revision) => {
    if (e.sender !== win.webContents) return
    if (testing) {
      if (win.isVisible() || win.isFocused() || win.isFocusable() || revision !== 1) return fatal()
      console.log('OK • renderização oculta • sem foco • ' + screen.getAllDisplays().length + ' telas')
      return app.exit(0)
    }
    output.painted(revision)
  })
  await win.loadFile(path.join(__dirname, 'index.html'))
  if (testing && process.argv.includes('--video')) {
    win.webContents.setFrameRate(60)
    win.webContents.on('paint', () => {})
    win.webContents.startPainting()
    setTimeout(fatal, 60000)
    await require('./verify-loop.cjs')(win)
    return app.exit(0)
  }
  const connection = await require('./connection.cjs')()
  let testUntil = 0
  let baseTheme, patch, previousTheme
  function applyStyle() {
    const current = { ...baseTheme, ...patch }
    const key = JSON.stringify(current)
    if (previousTheme !== key) win.webContents.send('theme', current)
    previousTheme = key
  }
  if (testing) id = screen.getAllDisplays().find(d => selectScreen(screen.getAllDisplays(),screen.getPrimaryDisplay(),d.id))?.id
  const openEditor = require('./editor.cjs')(target, testing, controls, theme => {
    baseTheme = theme
    applyStyle()
  })
  if (!testing) app.on('second-instance', (_, args) => {
    if (args.includes('--editor')) openEditor().catch(() => console.error('Falha ao abrir editor'))
  })
  function select(idToSave) {
    enabled = false
    id = idToSave
    reset()
    fs.writeFileSync(file, JSON.stringify({ id }))
  }
  async function controls(action, value) {
    const primary = screen.getPrimaryDisplay()
    const displays = screen.getAllDisplays()
    if (action === 'info') return {
      id, enabled, status, checking:testUntil > Date.now(), ...connection.info(),
      displays: displays.map(d => ({
        id:d.id, label:d.label || 'Tela ' + d.id, width:Math.round(d.size.width*d.scaleFactor),
        height:Math.round(d.size.height*d.scaleFactor), bounds:d.bounds,
        available:!!selectScreen(displays,primary,d.id)
      }))
    }
    if (testing) return
    if (action === 'monitor' && selectScreen(displays,primary,value)) select(value)
    if (action === 'activate' && target()) { enabled = true; reset() }
    if (action === 'hide') { enabled = false; reset() }
    if (action === 'pattern' && target() && !enabled) {
      enabled = true
      reset()
      testUntil = Date.now() + 5000
      const ticket = generation
      setTimeout(() => {
        if (ticket === generation) { enabled = false; reset() }
      }, 5000)
    }
    if (['test','connect','import','bridge'].includes(action)) {
      const b = target()?.bounds
      const result = await connection.configure(action,value,b ? b.width/b.height : 16/9)
      if (result.ok && ['connect','bridge'].includes(action)) reset()
      return result
    }
  }
  if (testing) {
    setTimeout(fatal, 12000)
    await require('./verify-connection.cjs')()
    const editor = await openEditor()
    await require('./verify-editor.cjs')(editor, win)
    editor.close()
    const secondary = screen.getAllDisplays().find(d => selectScreen(screen.getAllDisplays(), screen.getPrimaryDisplay(), d.id))
    if (secondary) {
      win.setBounds(secondary.bounds)
      if (!sameBounds(win.getBounds(), secondary.bounds)) return fatal()
      console.log('Área secundária em DIP', win.getBounds())
    }
    send(1, { visible: true, id: 'check', index: 0, texts: ['Teste oculto'] })
    return
  }
  win.setAlwaysOnTop(true, 'screen-saver')
  tray = new Tray(icon())
  function menu() {
    const primary = screen.getPrimaryDisplay()
    const displays = screen.getAllDisplays()
    const available = target()
    tray.setToolTip('Holyrics Motion • ' + status)
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Holyrics Motion  •  ' + status, enabled: false },
      { label: 'Configurações e perfis…', click: () => openEditor().catch(() => console.error('Falha ao abrir editor')) },
      { type: 'separator' },
      ...displays.map(d => ({
        label: (d.label || 'Tela ' + d.id) + '  ' + Math.round(d.size.width * d.scaleFactor) + ' × ' +
          Math.round(d.size.height * d.scaleFactor) + (d.id === primary.id ? '  (operador)' : ''),
        type: 'checkbox', checked: d.id === id && !!available, enabled: !!selectScreen(displays, primary, d.id),
        click: () => select(d.id)
      })),
      { type: 'separator' },
      { label: 'Ativar projeção', type: 'checkbox', checked: enabled, enabled: !!available,
        click: () => { enabled = !enabled; reset() } },
      { label: 'Ocultar agora', click: () => { enabled = false; reset() } },
      { label: 'Encerrar', click: () => { output.hide(); app.quit() } }
    ]))
  }
  function report(text) {
    if (status !== text) { status = text; menu() }
  }
  function reset() {
    if (testUntil) { enabled = false; testUntil = 0 }
    generation++
    output.hide()
    patch = undefined
    applyStyle()
    const display = target()
    if (display) win.setBounds(display.bounds)
    status = !enabled ? 'Desativada' : display ? 'Aguardando leitura' : 'Tela ausente'
    menu()
  }
  for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(event, reset)
  powerMonitor.on('suspend', reset)
  powerMonitor.on('resume', reset)
  powerMonitor.on('lock-screen', () => { enabled = false; reset() })
  enabled = process.argv.includes('--activate') && !!target()
  reset()
  if (process.argv.includes('--editor')) await openEditor()
  console.log('Holyrics Motion • ' + status)
  async function poll() {
    const ticket = generation
    let delay = 250
    try {
      if (!enabled || !target()) return
      if (testUntil) {
        output.update({ visible:true, id:'check', index:0, texts:['Teste de projeção\nHolyrics Motion'] }, testUntil)
        report('Teste de tela')
        return
      }
      const bounds = target().bounds
      const packet = await connection.packet(bounds.width/bounds.height)
      if (ticket !== generation) return
      if (Number.isInteger(packet.interval)) delay = Math.max(100, Math.min(2000, packet.interval))
      const state = lyrics(packet)
      patch = state && connection.info().direct ? packet.patch : undefined
      applyStyle()
      output.update(state, Date.now() + delay + 1600)
      const reason = packet.state?.reason
      const unavailable = typeof reason === 'string' && /HTTP|indisponível|inválida|Erro da API|Falha na API/.test(reason)
      if (!packet.live) report('Simulador bloqueado')
      else if (!state) report(unavailable ? 'Erro na integração' : 'Sem letra')
      else if (!valid()) report('Saída indisponível')
      else report(patch ? 'Música · tema do Holyrics' : 'Música')
    } catch {
      if (ticket === generation) {
        output.hide()
        report('Servidor indisponível')
      }
    } finally {
      setTimeout(poll, delay)
    }
  }
  setInterval(() => {
    output.check()
    if (process.connected) process.send('alive')
  }, 200)
  poll()
}
