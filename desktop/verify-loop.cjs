// Somente no perfil de teste. Acompanha duas voltas sem salvar imagens ou caminhos.
const { app } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
module.exports = async function verifyLoop(win) {
  const saved = path.join(app.getPath('appData'), 'Holyrics Motion', 'visual.json')
  const theme = JSON.parse(fs.readFileSync(saved, 'utf8'))
  assert.equal(theme.background, 'video')
  await win.webContents.executeJavaScript(`
    window.loopCheck = new Promise((resolve, reject) => {
      const create = document.createElement.bind(document)
      const sample = create('canvas')
      sample.width = 32
      sample.height = 18
      const ctx = sample.getContext('2d', { willReadFrequently: true })
      let loops = 0, checks = 0, dark = 0, previous = 0, video, after = 0, min = 255
      const levels = new Set()
      document.createElement = (...args) => {
        const el = create(...args)
        if (args[0] === 'video') {
          video = el
          document.createElement = create
        }
        return el
      }
      function check() {
        const surface = document.querySelector('canvas.media')
        if (surface && video && surface.width === video.videoWidth && video.currentTime > 0) {
          if (video.currentTime + 0.15 < previous) loops++
          previous = video.currentTime
          if (previous > video.duration - 0.45 || (loops && previous < 0.45)) {
            ctx.drawImage(surface, 0, 0, 32, 18)
            const pixels = ctx.getImageData(0,0,32,18).data
            let sum = 0
            for (let i = 0; i < pixels.length; i += 4) sum += pixels[i]+pixels[i+1]+pixels[i+2]
            const light = sum / (32*18*3)
            levels.add(light)
            min = Math.min(min, light)
            if (light < 2) dark++
            checks++
          }
          if (loops >= 2 && ++after > 24) {
            clearInterval(timer)
            resolve({ loops, checks, dark, min, levels: levels.size })
          }
        }
      }
      const timer = setInterval(check, 16)
    }); void 0
  `)
  win.webContents.send('theme', theme)
  const report = await win.webContents.executeJavaScript('window.loopCheck')
  console.log('Amostras de brilho ao redor do loop', report)
  assert.ok(report.checks > 10 && report.dark === 0 && report.levels > 4)
}
