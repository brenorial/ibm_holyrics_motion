// Conversão aproximada do tamanho em % da altura para o tamanho responsivo da coluna.
export function fromHolyrics(theme, ratio) {
  const patch = {}
  const hex = color => typeof color === 'string' && /^#?[0-9a-f]{6}$/i.test(color)
    ? '#' + color.replace('#','') : null
  const { font, background, align } = theme
  if (typeof font?.name === 'string' && font.name.trim()) patch.font = font.name.trim()
  if (typeof font?.bold === 'boolean') patch.weight = font.bold ? 700 : 400
  if (hex(font?.color)) patch.color = hex(font.color)
  if (font?.size > 0 && Number.isFinite(font.size)) {
    patch.size = Math.round(font.size * 100 / Math.min(7, 4.7 * ratio))
  }
  if (Number.isFinite(font?.line_spacing)) patch.leading = Math.round(100 * (1 + font.line_spacing))
  if (['left','center','right'].includes(align?.horizontal)) patch.align = align.horizontal
  if (background?.type === 'color' && hex(background.id)) {
    patch.first = hex(background.id)
    patch.background = 'solid'
    patch.media = ''
  }
  return patch
}
