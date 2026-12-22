export const defaults = {
  font: 'Segoe UI', weight: 700, size: 100, color: '#ffffff', align: 'center',
  background: 'original', first: '#101525', second: '#653353', shade: 35, media: '',
  effect: 'column', duration: 520, blur: 17, nextBlur: 5,
  before: 2, after: 2, pastOpacity: 38, nextOpacity: 54, leading: 118, gap: 5
}
export function normalizeTheme(value = {}) {
  const t = { ...defaults }
  if (typeof value?.font === 'string' && /^[\p{L}\p{N} ._()+-]{1,100}$/u.test(value.font)) t.font = value.font
  for (const key of ['color','first','second']) {
    if (/^#[0-9a-f]{6}$/i.test(value?.[key])) t[key] = value[key]
  }
  for (const [key, options] of Object.entries({
    weight: [400,500,600,700,800,900], align: ['left','center','right'],
    background: ['original','solid','gradient','image','video'],
    effect: ['column','space','tunnel','none']
  })) if (options.includes(value?.[key])) t[key] = value[key]
  for (const [key,min,max] of [['size',50,200],['shade',0,90],['duration',100,1600],
    ['blur',0,80],['nextBlur',0,80],['before',0,5],['after',0,5],
    ['pastOpacity',0,100],['nextOpacity',0,100],['leading',100,200],['gap',1,15]]) {
    if (Number.isInteger(value?.[key])) t[key] = Math.min(max, Math.max(min, value[key]))
  }
  if (['image','video'].includes(t.background) && typeof value?.media === 'string' &&
      /^file:\/\/\/[a-z]:\//i.test(value.media)) t.media = value.media
  return t
}
