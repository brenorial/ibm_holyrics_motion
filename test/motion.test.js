import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { normalize, transition } from '../public/state.js'
import { adapter } from '../src/holyrics.js'
import { simulator } from '../public/mock.js'

const song = {
  id: '1', name: 'Canção', type: 'song', slide_number: 1, total_slides: 3,
  slide_type: 'default', slides: [
    { number: 3, text: 'Luz' }, { number: 1, text: 'Luz' },
    { number: 2, text: 'Céu & <paz>\r\nCoração' }
  ]
}
const envelope = data => ({ status: 'ok', data })
const parse = overrides => normalize(envelope({ ...song, ...overrides }))

test('ordena, mantém grupos, acentos e refrões repetidos', () => {
  const first = parse()
  assert.deepEqual(first.texts, ['Luz', 'Céu & <paz>\nCoração', 'Luz'])
  const last = parse({ slide_number: 3 })
  assert.equal(transition(first, last), 'forward')
  assert.equal(transition(last, first), 'back')
  assert.equal(transition(first, parse()), 'hold')
  assert.equal(transition(first, parse({ id: '2' })), 'load')
  assert.equal(transition(first, parse({ name: 'Outro' })), 'metadata')
  assert.equal(transition(first, parse({ slides: song.slides.toReversed() })), 'hold')
})

test('letra extensa e edição no mesmo slide', () => {
  const slides = Array.from({ length: 500 }, (_, i) => ({ number: i + 1, text: 'Á'.repeat(500) }))
  const data = { slides, total_slides: 500, slide_number: 500 }
  const before = parse(data)
  assert.equal(before.texts[499].length, 500)
  slides[499].text = 'Edição'
  assert.equal(transition(before, parse(data)), 'load')
})

test('libera a saída em conteúdo alheio, especial, vazio ou ambíguo', () => {
  for (const type of ['verse','image','announcement','text','audio','unknown']) {
    assert.equal(parse({ type }).visible, false)
  }
  for (const slide_type of ['blank','black','wallpaper','final_slide',undefined]) {
    assert.equal(parse({ slide_type }).visible, false)
  }
  for (const override of [{ id: '' }, { slide_number: 0 }, { slide_number: 4 },
    { slide_number: 1.2 }, { total_slides: 4 }, { slides: null },
    { slides: [song.slides[0], ...song.slides.slice(0, 2)] },
    { slides: [{ number: 1, text: ' ' }], total_slides: 1 }]) {
    assert.equal(parse(override).visible, false)
  }
  for (const body of [null, {}, envelope(null), { status: 'error', data: song }]) {
    assert.equal(transition(parse(), normalize(body)), 'clear')
  }
})

test('simulador acompanha comandos e recupera após interrupções', () => {
  const act = simulator()
  const initial = act()
  assert.equal(act('next').index, initial.index + 1)
  assert.deepEqual(act('prev'), initial)
  assert.notEqual(act('switch').id, initial.id)
  for (const command of ['black','verse','video','end','offline']) {
    const hidden = act(command)
    assert.equal(hidden.visible, false)
    assert.equal(transition(hidden, act('resume')), 'load')
  }
})

test('HTTP local verifica POST, token, timeout, falhas e reconexão', async t => {
  const token = 'teste + ?&'
  let mode = 'ok'
  const server = createServer(async (req, res) => {
    assert.equal(req.method, 'POST')
    const url = new URL(req.url, 'http://localhost')
    assert.match(url.pathname, /^\/api\/Get(CurrentPresentation|F8|F9|F10)$/)
    assert.equal(url.searchParams.get('token'), token)
    assert.equal(req.headers['content-type'], 'application/json')
    let body = ''
    for await (const part of req) body += part
    if (url.pathname !== '/api/GetCurrentPresentation') {
      assert.deepEqual(JSON.parse(body), {})
      if (mode === 'denied' && url.pathname.endsWith('GetF9')) {
        return res.writeHead(401).end(JSON.stringify({ error: { unauthorized_actions: 'GetF9' } }))
      }
      return res.end(JSON.stringify(envelope(url.pathname.endsWith(mode))))
    }
    assert.deepEqual(JSON.parse(body), { include_slides: true })
    if (mode === 'timeout') return
    if (mode === 'bad') return res.end('invalid')
    if (mode === 'invalid') return res.writeHead(401).end('{"status":"error","error":"invalid token"}')
    if (mode === '403') return res.writeHead(403).end(token)
    if (mode === 'redirect') return res.writeHead(302, { Location: '/' }).end()
    res.end(JSON.stringify(envelope(song)))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); server.closeAllConnections() })
  const read = adapter({ port: server.address().port, token: ' ' + token + '\r', timeout: 400 })
  assert.deepEqual(await read(), parse())
  mode = 'invalid'
  assert.equal((await read()).reason, 'HTTP 401 · GetCurrentPresentation · Token inválido')
  mode = 'denied'
  assert.equal((await read()).reason, 'HTTP 401 · GetF9 · Permissão ausente')
  for (mode of ['F8','F9','F10','403','redirect','bad','timeout']) {
    const result = await read()
    assert.equal(result.visible, false)
    assert.ok(!JSON.stringify(result).includes(token))
  }
  mode = 'ok'
  assert.deepEqual(await read(), parse())
  server.close()
  server.closeAllConnections()
  assert.equal((await read()).visible, false)
})

test('não inicia integração real sem credenciais e porta válidas', () => {
  assert.throws(() => adapter({ port: 1234 }))
  assert.throws(() => adapter({ token: 'test', port: 0 }))
})
