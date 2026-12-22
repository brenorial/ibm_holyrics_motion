const { BrowserWindow, ipcMain, screen, dialog, app } = require('electron')
const { execFile } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { library, initialLibrary } = require('./profiles.js')
const { normalizeTheme } = require('./theme.js')

function fonts() {
  return new Promise(resolve => {
    execFile(path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-NoProfile','-NonInteractive','-Command',
        '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Add-Type -AssemblyName System.Drawing; [System.Drawing.FontFamily]::Families.Name'],
      { windowsHide: true, timeout: 8000 }, (err, stdout) =>
        resolve(err ? [] : stdout.trim().split(/\r?\n/).filter(font => normalizeTheme({font}).font === font)))
  })
}

module.exports = function setupEditor(target, testing, controls, onTheme) {
  const file = path.join(app.getPath('userData'), 'visual.json')
  let outputClosing = false
  app.on('before-quit', () => { outputClosing = true })
  let editor, book = initialLibrary(), installed, changed = false
  try {
    const value = JSON.parse(fs.readFileSync(file,'utf8'))
    book = value.profiles ? library(value) : initialLibrary(value)
  } catch {}
  const active = () => book.profiles[book.active].theme
  const allowed = new Set(book.profiles.map(p => p.theme.media))
  const send = () => onTheme(active())
  send()
  function handle(channel, action) {
    ipcMain.handle(channel, (event, ...args) => {
      if (!editor || event.sender !== editor.webContents) throw Error('Janela inválida')
      return action(...args)
    })
  }
  handle('theme-read', () => ({ ...book, theme:active(), bounds: target()?.bounds }))
  handle('theme-dirty', () => { changed = true })
  handle('control', (action, value) => controls(action,value))
  handle('theme-fonts', () => installed ??= fonts())
  handle('theme-choose', async type => {
    const image = type === 'image'
    const result = await dialog.showOpenDialog(editor, {
      properties: ['openFile'], filters: [{ name: image ? 'Imagem' : 'Vídeo',
        extensions: image ? ['jpg','jpeg','png','webp'] : ['mp4','webm'] }]
    })
    const selected = result.filePaths[0]
    if (!selected || !/^[a-z]:[\\/]/i.test(selected)) return ''
    const url = pathToFileURL(selected).href
    allowed.add(url)
    return url
  })
  handle('theme-save', async draft => {
    const next = library(draft, allowed)
    const theme = next.profiles[next.active].theme
    await fs.promises.writeFile(file + '.tmp', JSON.stringify({ ...theme, ...next }))
    await fs.promises.rename(file + '.tmp', file)
    book = next
    changed = false
    send()
    return true
  })
  return async function open() {
    if (editor) {
      if (editor.isMinimized()) editor.restore()
      editor.show()
      return editor
    }
    const area = screen.getPrimaryDisplay().workArea
    const width = Math.min(1180, area.width), height = Math.min(840, area.height)
    editor = new BrowserWindow({
      width, height, x: area.x + Math.floor((area.width-width)/2), y: area.y + Math.floor((area.height-height)/2),
      show: false, backgroundColor: '#10121a', autoHideMenuBar: true,
      webPreferences: { preload: path.join(__dirname,'editor-preload.cjs'), sandbox: true,
        contextIsolation: true, nodeIntegration: false, backgroundThrottling: !testing }
    })
    editor.setMenu(null)
    editor.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    editor.webContents.on('will-navigate', e => e.preventDefault())
    editor.on('close', event => {
      if (!testing && changed && !outputClosing) {
        event.preventDefault()
        dialog.showMessageBox(editor, {
          type:'question', message:'Descartar mudanças nos perfis?',
          buttons:['Continuar editando','Descartar'], cancelId:0, defaultId:0
        }).then(({response}) => {
          if (response === 1 && editor) { changed = false; editor.close() }
        })
      }
    })
    editor.on('closed', () => { editor = undefined; changed = false })
    await editor.loadFile(path.join(__dirname, 'editor.html'))
    if (!testing && editor) {
      editor.show()
      if (!editor.isVisible()) editor.show()
    }
    return editor
  }
}
