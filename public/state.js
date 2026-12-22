const hidden = reason => ({ visible: false, reason })

export function normalize(response) {
  if (response?.status !== 'ok') return hidden('Falha na API')
  const item = response.data
  if (item === null) return hidden('Apresentação encerrada')
  if (item?.type !== 'song') {
    const reasons = new Map([
      ['verse', 'Versículo'], ['image', 'Imagem'], ['announcement', 'Aviso'],
      ['text', 'Texto'], ['audio', 'Áudio']
    ])
    return hidden(reasons.get(item?.type) ?? 'Outro conteúdo')
  }
  if (item.slide_type !== 'default') {
    return hidden(item.slide_type === 'black' ? 'Tela preta' : 'Slide especial ou desconhecido')
  }
  const { id, name, slide_number: number, total_slides: total, slides } = item
  if (typeof id !== 'string' || !id.trim() || !Array.isArray(slides) ||
      slides.length !== total || !Number.isInteger(number) || number < 1 || number > total) {
    return hidden('Apresentação incompleta')
  }
  const texts = Array(total)
  for (const slide of slides) {
    const n = slide?.number
    if (!Number.isInteger(n) || n < 1 || n > total || texts[n - 1] !== undefined ||
        typeof slide.text !== 'string') return hidden('Slides inválidos')
    texts[n - 1] = slide.text.replace(/\r\n?/g, '\n')
  }
  if (!texts[number - 1].trim()) return hidden('Slide vazio')
  return { visible: true, id, name: typeof name === 'string' ? name : '',
    index: number - 1, texts }
}

export function transition(previous, next) {
  if (JSON.stringify(previous) === JSON.stringify(next)) return 'hold'
  if (!next.visible) return 'clear'
  if (!previous?.visible || previous.id !== next.id ||
      JSON.stringify(previous.texts) !== JSON.stringify(next.texts)) return 'load'
  if (previous.index === next.index) return 'metadata'
  return previous.index < next.index ? 'forward' : 'back'
}
