import { transition } from '../public/state.js'
import { render } from '../public/layout.js'
import { applyTheme } from './appearance.js'

let previous, last
window.motion.theme(value => applyTheme(value))
window.addEventListener('error', window.motion.fail)
window.addEventListener('unhandledrejection', window.motion.fail)
window.motion.listen((revision, state) => {
  if (revision !== last + 1) previous = undefined
  last = revision
  const change = transition(previous, state)
  if (change !== 'hold') render(state, change)
  previous = state
  requestAnimationFrame(() => {
    const active = document.querySelector('.line.active')
    if (!active?.textContent.trim() || !active.offsetHeight) return window.motion.fail()
    window.motion.painted(revision)
  })
})
setInterval(window.motion.pulse, 300)
window.motion.pulse()
