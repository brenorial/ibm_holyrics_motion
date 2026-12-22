// Coordenadas em DIP do Electron, inclusive para monitores à esquerda ou acima.
export function selectScreen(displays, primary, id) {
  const target = displays.find(d => d.id === id)
  if (!target || target.id === primary.id || [-1, -10].includes(id)) return null
  const a = target.bounds, b = primary.bounds
  if (a.width <= 0 || a.height <= 0) return null
  const overlap = a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y
  return overlap ? null : target
}

export function sameBounds(a, b) {
  return ['x', 'y', 'width', 'height'].every(key => a[key] === b[key])
}

export function lyrics(packet) {
  const s = packet?.state
  if (packet?.live !== true || s?.visible !== true || typeof s.id !== 'string' ||
      !s.id.trim() || !Array.isArray(s.texts) || !Number.isInteger(s.index) ||
      !s.texts.every(t => typeof t === 'string') || !s.texts[s.index]?.trim()) return null
  return { visible: true, id: s.id, texts: s.texts, index: s.index }
}

// Invalida tanto respostas HTTP anteriores quanto confirmações de render atrasadas.
export class Output {
  revision = 0
  current = null
  expires = 0
  pendingUntil = 0
  constructor(window, valid, send) {
    this.window = window
    this.valid = valid
    this.send = send
  }
  hide() {
    this.revision++
    this.window.hide()
    this.expires = 0
    this.pendingUntil = 0
    this.current = null
  }
  update(state, deadline) {
    if (!state || !this.valid() || Date.now() >= deadline) return this.hide()
    if (this.current && this.stale()) this.hide()
    this.expires = deadline
    if (JSON.stringify(state) === JSON.stringify(this.current)) {
      // O Holyrics pode recolocar suas janelas topmost à frente entre dois slides.
      if (!this.pendingUntil && this.window.isVisible()) this.window.moveTop()
      return
    }
    this.current = state
    if (!this.pendingUntil) this.pendingUntil = Date.now() + 1200
    this.send(++this.revision, state)
  }
  painted(revision) {
    if (!this.current || revision !== this.revision) return
    if (!this.valid() || this.stale()) return this.hide()
    this.pendingUntil = 0
    if (!this.window.isVisible()) this.window.showInactive()
    this.window.moveTop()
  }
  stale() {
    return Date.now() >= this.expires || (this.pendingUntil > 0 && Date.now() >= this.pendingUntil)
  }
  check() {
    if (this.current && (!this.valid() || this.stale())) this.hide()
  }
}
