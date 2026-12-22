import { normalize } from './state.js'

const songs = [
  ['Luz da manhã', 'Antes que o dia amanheça\nJá posso ouvir tua voz',
    'Tua luz atravessa o vale\nE acende o céu em nós',
    'Cada passo é uma promessa\nCada sopro, uma canção',
    'Tua luz atravessa o vale\nE acende o céu em nós',
    'Ao nascer de um novo dia\nEu te dou meu coração'],
  ['Casa de paz', 'Abre as portas desta casa', 'Há lugar para quem chega\nHá descanso para nós',
    'Faz de nós um só caminho\nUma mesa, um só pão']
]

export function simulator() {
  let song = 0, number = 2
  return action => {
    if (action === 'offline') return { visible: false, reason: 'Sem conexão' }
    if (action === 'video') return { visible: false, reason: 'Vídeo simulado' }
    if (action === 'end') return normalize({ status: 'ok', data: null })
    if (action === 'switch') { song = 1 - song; number = 1 }
    const [name, ...texts] = songs[song]
    if (action === 'next') number = Math.min(number + 1, texts.length)
    if (action === 'prev') number = Math.max(number - 1, 1)
    return normalize({ status: 'ok', data: {
      id: 'demo-' + song, name, type: action === 'verse' ? 'verse' : 'song',
      slide_type: action === 'black' ? 'black' : 'default',
      slide_number: number, total_slides: texts.length,
      slides: texts.map((text, i) => ({ number: i + 1, text }))
    } })
  }
}
