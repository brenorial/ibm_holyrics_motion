import { normalizeTheme } from './theme.js'

const presets = [
  ['Minimalista', { background:'solid', first:'#080a0f', weight:600, before:0, after:1, nextOpacity:32, nextBlur:0, duration:360 }],
  ['Cinematográfico', { background:'gradient', first:'#0b1222', second:'#364b67', effect:'space', duration:900, before:1, after:1, gap:8 }],
  ['Candlelight', { background:'gradient', first:'#1e1010', second:'#723916', color:'#fff1ca', font:'Georgia', weight:400, duration:820, blur:25 }],
  ['Apple Music Style', { align:'left', weight:800, size:110, blur:30, nextBlur:10, pastOpacity:30, nextOpacity:55, duration:600 }],
  ['Clássico', { font:'Arial', background:'solid', first:'#000000', effect:'none', before:0, after:0, size:120 }]
]

export function initialLibrary(legacy) {
  return { active: 0, profiles: [['Meu painel',legacy], ...presets].map(([name, value]) =>
    ({ name, theme: normalizeTheme(value) })) }
}

export function library(value, allowed) {
  if (!Array.isArray(value?.profiles) || !Number.isInteger(value.active) ||
      !value.profiles[value.active] || value.profiles.length > 100) throw Error('Perfis inválidos')
  const names = new Set()
  const profiles = value.profiles.map(item => {
    const name = typeof item?.name === 'string' ? item.name.trim() : ''
    const key = name.toLocaleLowerCase('pt-BR')
    if (!name || name.length > 48 || names.has(key)) throw Error('Use nomes distintos')
    names.add(key)
    const theme = normalizeTheme(item.theme)
    if (['image','video'].includes(theme.background) &&
      (!theme.media || (allowed && !allowed.has(theme.media)))) throw Error('Mídia inválida')
    return { name, theme }
  })
  return { active: value.active, profiles }
}

export function uniqueName(profiles, base) {
  const names = new Set(profiles.map(p => p.name.trim().toLowerCase()))
  let name = base.slice(0, 48)
  for (let i = 2; names.has(name.toLowerCase()); i++) name = base.slice(0,43) + ' ' + i
  return name
}
