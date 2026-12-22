import { configure } from '../public/layout.js'
import { normalizeTheme } from './theme.js'
import { videoLoop } from './video-loop.js'

let source, disposeMedia
export function applyTheme(value, onError = () => {}) {
  const t = normalizeTheme(value)
  const stage = document.querySelector('#stage')
  const section = stage.parentElement
  const scale = t.size / 100
  const style = {
    font: '"' + t.font + '", "Segoe UI", sans-serif', weight: t.weight,
    size: 'min(' + 7 * scale + 'cqh,' + 4.7 * scale + 'cqw)',
    align: t.align, origin: t.align, active: t.color, above: t.color, below: t.color,
    lh: t.leading / 100, gap: t.gap + 'cqh'
  }
  for (const [key,val] of Object.entries(style)) stage.style.setProperty('--' + key, val)
  section.style.background = t.background === 'original' ? '' : t.background === 'gradient'
    ? 'linear-gradient(135deg,' + t.first + ',' + t.second + ')' : t.first
  const key = t.background + t.media
  if (key !== source) {
    source = key
    disposeMedia?.()
    disposeMedia = undefined
    if (t.media) {
      const fail = () => {
        if (source !== key) return
        disposeMedia?.()
        disposeMedia = undefined
        source = undefined
        onError()
      }
      let el
      if (t.background === 'video') {
        const loop = videoLoop(t.media, fail)
        el = loop.element
        disposeMedia = loop.dispose
      } else {
        el = document.createElement('img')
        disposeMedia = () => { el.onerror = null; el.remove() }
        el.onerror = fail
        el.src = t.media
      }
      el.className = 'media'
      Object.assign(el.style, { position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover' })
      section.prepend(el)
    }
  }
  section.style.backgroundColor = t.media ? '#000000' : ''
  if (!t.media && t.background === 'solid') section.style.backgroundColor = t.first
  const media = section.querySelector('.media')
  if (media) media.style.opacity = 1 - t.shade / 100
  configure(t)
}
