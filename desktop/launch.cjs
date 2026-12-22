// Supervisor separado do loop de eventos da janela.
const { spawn } = require('node:child_process')
const path = require('node:path')
const { HOLYRICS_TOKEN, ...env } = process.env
const app = spawn(require('electron'), [path.join(__dirname, 'main.cjs'), ...process.argv.slice(2)], {
  env, stdio: ['ignore', 'inherit', 'inherit', 'ipc'], windowsHide: !process.argv.includes('--editor')
})
let limit = Date.now() + 15000
app.on('message', message => {
  if (message === 'alive') limit = Date.now() + 3500
})
const timer = setInterval(() => {
  if (Date.now() > limit) {
    console.error('Supervisor encerrou a projeção sem resposta.')
    app.kill()
    clearInterval(timer)
  }
}, 300)
app.on('exit', code => {
  clearInterval(timer)
  process.exitCode = code ?? 1
})
process.on('SIGINT', () => app.kill())
