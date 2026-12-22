import { transition } from './state.js'
import { simulator } from './mock.js'
import { render } from './layout.js'

const $ = selector => document.querySelector(selector)
let previous, expiry
function show(state) {
  const change = transition(previous, state)
  if (change === 'hold') return
  if (change !== 'metadata') render(state, change)
  $('#empty').hidden = state.visible
  $('#empty').textContent = state.reason ?? ''
  $('#song').textContent = state.visible ? state.name || 'Música' : 'Sem letra'
  $('#position').textContent = state.visible ? 'Slide ' + (state.index + 1) + ' de ' + state.texts.length : ''
  previous = state
}

function clear() {
  previous = undefined
  show({ visible: false, reason: 'Prévia indisponível' })
}
window.addEventListener('error', clear)
window.addEventListener('unhandledrejection', clear)

async function sync() {
  let delay = 1000
  try {
    const response = await fetch('/state', { signal: AbortSignal.timeout(1800) })
    const { live, state, interval } = await response.json()
    if (live === false) {
      $('#mode').textContent = 'Simulador • Fase 1'
      const simulate = simulator()
      $('#stage').closest('section').setAttribute('aria-label', 'Simulação local')
      $('nav').hidden = false
      $('nav').onclick = event => {
        if (event.target.dataset.action) show(simulate(event.target.dataset.action))
      }
      show(simulate())
      return
    }
    $('#mode').textContent = 'API local • Fase 1'
    delay = interval
    show(state)
    clearTimeout(expiry)
    expiry = setTimeout(clear, delay + 2000)
  } catch {
    clear()
  }
  setTimeout(sync, delay)
}
sync()
