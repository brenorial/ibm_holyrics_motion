import test from 'node:test'
import assert from 'node:assert/strict'
import { Output, lyrics, selectScreen, sameBounds } from '../desktop/output.js'

const primary = { id: 1, bounds: { x: 0, y: 0, width: 1920, height: 1080 } }
const panel = { id: 2, bounds: { x: 1920, y: -387, width: 1080, height: 1920 } }
const song = { visible: true, id: '1', texts: ['Um','Dois'], index: 1 }

test('limita ao monitor escolhido, sem espelhamento ou migração para o principal', () => {
  const displays = [primary, panel]
  assert.equal(selectScreen(displays, primary, 2), panel)
  assert.equal(selectScreen(displays, primary, 1), null)
  assert.equal(selectScreen([primary], primary, 2), null)
  assert.equal(selectScreen(displays, panel, 2), null)
  assert.equal(selectScreen([{ ...primary, id: 2 }], primary, 2), null)
  assert.equal(selectScreen(displays, primary, 3), null)
  assert.equal(sameBounds(panel.bounds, { ...panel.bounds, y: 0 }), false)
})

test('apenas um slide real, válido e visível pode chegar à saída', () => {
  assert.deepEqual(lyrics({ live: true, state: song }), song)
  assert.equal(lyrics({ live: false, state: song }), null)
  for (const state of [null, {}, { ...song, visible: false }, { ...song, texts: [] },
    { ...song, index: -1 }, { ...song, texts: ['Um',' '] }]) {
    assert.equal(lyrics({ live: true, state }), null)
  }
})

function setup() {
  const win = {
    visible: false, safe: true, frames: [], raises: 0,
    moveTop() { assert.equal(this.visible, true); this.raises++ },
    hide() { this.visible = false },
    isVisible() { return this.visible },
    showInactive() { this.visible = true }
  }
  const output = new Output(win, () => win.safe, rev => win.frames.push(rev))
  const update = state => output.update(state, Date.now() + 3000)
  return { win, output, update }
}

test('recupera o topo sem foco ou nova animação apenas enquanto o slide é válido', () => {
  const { win, output, update } = setup()
  update(song)
  update(song)
  assert.equal(win.raises, 0)
  output.painted(1)
  assert.equal(win.raises, 1)
  update(song)
  assert.equal(win.raises, 2)
  assert.deepEqual(win.frames, [1])
  win.safe = false
  update(song)
  output.painted(1)
  assert.equal(win.raises, 2)
  assert.equal(win.visible, false)
})

test('espera o render, não repete a animação e invalida quadros antigos ao liberar', () => {
  const { win, output, update } = setup()
  update(song)
  assert.equal(win.visible, false)
  output.painted(1)
  assert.equal(win.visible, true)
  update({ ...song })
  assert.deepEqual(win.frames, [1])
  update({ ...song, index: 0 })
  update(null)
  output.painted(2)
  assert.equal(win.visible, false)
})

test('leituras repetidas não mantêm uma letra antiga se o próximo quadro travar', () => {
  const { win, output, update } = setup()
  update(song)
  output.painted(1)
  update({ ...song, index: 0 })
  output.pendingUntil = Date.now() - 1
  update({ ...song, index: 0 })
  assert.equal(win.visible, false)
  output.painted(2)
  assert.equal(win.visible, false)
})

test('retira por desconexão ou expiração, recupera somente com nova confirmação', () => {
  const { win, output, update } = setup()
  update(song)
  output.painted(1)
  win.safe = false
  output.check()
  assert.equal(win.visible, false)
  win.safe = true
  update(song)
  output.painted(1)
  assert.equal(win.visible, false)
  output.painted(win.frames.at(-1))
  assert.equal(win.visible, true)
  output.expires = Date.now() - 1
  output.check()
  assert.equal(win.visible, false)
})
