import test from 'node:test'
import assert from 'node:assert/strict'
import { videoLoop } from '../desktop/video-loop.js'

test('preserva a imagem enquanto o vídeo busca o início e aguarda dados', t => {
  const frames = []
  let callback, removed = false
  const canvas = {
    getContext: () => ({ drawImage: v => frames.push(v.currentTime) }),
    remove() { removed = true }
  }
  const video = {
    currentTime: 10.98, readyState: 4, HAVE_CURRENT_DATA: 2, videoWidth: 1920, videoHeight: 1080,
    requestVideoFrameCallback(fn) { callback = fn; return 1 },
    cancelVideoFrameCallback() { callback = null },
    play: async () => {}, pause() {}, removeAttribute() {}, load() {}
  }
  globalThis.document = { createElement: tag => tag === 'video' ? video : canvas }
  t.after(() => { delete globalThis.document })
  const loop = videoLoop('file:///C:/teste.mp4', () => assert.fail())
  callback()
  video.seeking = true
  video.currentTime = 0
  callback()
  video.seeking = false
  video.readyState = 1
  callback()
  assert.deepEqual(frames, [10.98])
  video.readyState = 4
  callback()
  assert.deepEqual(frames, [10.98, 0])
  loop.dispose()
  assert.equal(callback, null)
  assert.ok(removed && video.muted && video.loop)
})
