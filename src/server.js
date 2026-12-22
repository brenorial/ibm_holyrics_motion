import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { adapter } from './holyrics.js'

const live = process.argv.includes('--live')
const interval = Number(process.env.MOTION_POLL_MS ?? 250)
if (!Number.isInteger(interval) || interval < 100 || interval > 2000) {
  throw Error('MOTION_POLL_MS deve estar entre 100 e 2000.')
}
const read = live && adapter({
  port: Number(process.env.HOLYRICS_PORT), token: process.env.HOLYRICS_TOKEN
})
const assets = new Map(['index.html', 'layout.css', 'style.css', 'layout.js', 'app.js',
  'mock.js', 'state.js'].map(name => [
  name === 'index.html' ? '/' : '/' + name,
  readFileSync(new URL('../public/' + name, import.meta.url))
]))

// Uma única consulta em voo, inclusive com várias prévias abertas.
let pending
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method !== 'GET' || req.headers.host !== '127.0.0.1:4173') return res.writeHead(403).end()
  if (req.url === '/state') {
    res.setHeader('Content-Type', 'application/json')
    if (!live) return res.end(JSON.stringify({ live }))
    pending ??= read().finally(() => { pending = undefined })
    return res.end(JSON.stringify({ live, interval, state: await pending }))
  }
  if (!assets.has(req.url)) return res.writeHead(404).end()
  const mime = req.url.endsWith('.js') ? 'text/javascript' :
    req.url.endsWith('.css') ? 'text/css' : 'text/html'
  res.setHeader('Content-Type', mime + '; charset=utf-8')
  res.end(assets.get(req.url))
})
server.listen(4173, '127.0.0.1', () =>
  console.log('Holyrics Motion • ' + (live ? 'API local' : 'Simulador') + ' • http://127.0.0.1:4173/'))
