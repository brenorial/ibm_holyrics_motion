import { defaults, normalizeTheme } from './theme.js'
import { applyTheme } from './appearance.js'
import { render } from '../public/layout.js'
import { uniqueName, library } from './profiles.js'

const $ = id => document.getElementById(id)
const api = window.editor
const book = await api.read()
const { profiles } = book
let selected = book.active
let applied = profiles[selected]
let media = '', failed = false, saving = false, ratio
let info, lastDisplays
const status = message => { $('status').textContent = message }
const dirty = () => {
  api.dirty()
  status('Alterações na prévia · Salve para aplicar.')
}
const section = document.querySelector('section')
function fitFrame() {
  const frame = $('frame')
  const width = Math.min(frame.clientWidth, frame.clientHeight * ratio)
  section.style.width = width + 'px'
  section.style.height = width / ratio + 'px'
}
function display(bounds) {
  ratio = bounds ? bounds.width / bounds.height : 16 / 9
  $('resolution').textContent = bounds ? bounds.width + ' × ' + bounds.height : '16:9'
  fitFrame()
}
display(book.bounds)
new ResizeObserver(fitFrame).observe($('frame'))

const texts = ['Em cada passo', 'Quando amanhecer', 'O céu se abre', 'Antes que o dia amanheça',
  'Tua luz atravessa o vale\nE acende o céu em nós', 'Cada passo é uma promessa',
  'Uma voz, um coração', 'Há paz neste lugar', 'Até o sol voltar']
let index = 4
function slide(step) {
  index = (index + step + texts.length) % texts.length
  render({ texts, index }, !step ? 'load' : step > 0 ? 'forward' : 'back')
  $('position').textContent = 'Slide ' + (index + 1) + ' de ' + texts.length
}
$('next').onclick = () => slide(1)
$('prev').onclick = () => slide(-1)
slide(0)

function tab(name) {
  for (const button of document.querySelectorAll('[data-tab]')) {
    const visible = button.dataset.tab === name
    $(button.dataset.tab).hidden = !visible
    button.setAttribute('aria-pressed', visible)
  }
  document.querySelector('.scroll').scrollTop = 0
}
for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => tab(b.dataset.tab)

// Os ajustes gerais não alteram a aba nem o rascunho do perfil.
for (const button of document.querySelectorAll('#tools button')) {
  const panel = $(button.getAttribute('popovertarget'))
  function position() {
    const rect = button.getBoundingClientRect()
    const width = Math.min(430, window.innerWidth - 24)
    panel.style.setProperty('--left', Math.max(12, Math.min(rect.left, innerWidth - width - 12)) + 'px')
    panel.style.setProperty('--top', rect.bottom + 8 + 'px')
  }
  panel.addEventListener('beforetoggle', e => {
    if (e.newState === 'open') position()
  })
  window.addEventListener('resize', position)
}

const ranges = [
  ['size','Tamanho',50,200,'sizeOptions','%'],
  ['leading','Altura da linha',100,200,'sizeOptions','%'],
  ['shade','Escurecer',0,90,'shadeOptions','%'],
  ['duration','Duração',100,1600,'speedOptions',' ms'],
  ['gap','Distância entre slides',1,15,'speedOptions','%'],
  ['before','Quantidade',0,5,'previousOptions',''],
  ['pastOpacity','Opacidade',0,100,'previousOptions','%'],
  ['blur','Desfoque',0,80,'previousOptions',' px'],
  ['after','Quantidade',0,5,'futureOptions',''],
  ['nextOpacity','Opacidade',0,100,'futureOptions','%'],
  ['nextBlur','Desfoque',0,80,'futureOptions',' px']
]
for (const [id,title,min,max,group] of ranges) {
  const label = document.createElement('label')
  const input = document.createElement('input')
  Object.assign(input, { type:'range', id, min, max, step:id === 'duration' ? 10 : 1 })
  const output = document.createElement('output')
  output.id = id + 'Label'
  label.append(title, output, input)
  $(group).append(label)
}
const fields = Object.keys(defaults).filter(k => k !== 'media')
function load(t) {
  if (![...$('font').options].some(o => o.value === t.font)) $('font').add(new Option(t.font))
  for (const k of fields) $(k).value = t[k]
  media = t.media
  failed = false
  preview()
}
function read() {
  const data = { media }
  for (const k of fields) data[k] = typeof defaults[k] === 'number' ? Number($(k).value) : $(k).value
  return normalizeTheme(data)
}
function preview() {
  const t = read(), bg = t.background
  $('first').parentElement.hidden = !['solid','gradient'].includes(bg)
  $('second').parentElement.hidden = bg !== 'gradient'
  $('files').hidden = !['image','video'].includes(bg)
  $('file').textContent = media ? decodeURIComponent(media.split('/').pop()) : ''
  for (const [id,,,,,unit] of ranges) {
    const n = unit === ' px' ? t[id]/10 : t[id]
    $(id+'Label').textContent = n.toLocaleString('pt-BR') + unit
  }
  $('duration').disabled = t.effect === 'none'
  $('gap').disabled = ['space','tunnel'].includes(t.effect)
  $('save').disabled = saving || failed || (!$('files').hidden && !media)
  applyTheme(t, () => {
    failed = true
    status('Arquivo indisponível ou incompatível.')
    $('save').disabled = true
  })
}
function swatch(el,t) {
  el.style.background = t.background === 'solid' ? t.first : t.background === 'gradient'
    ? 'linear-gradient(135deg,' + t.first + ',' + t.second + ')' : 'linear-gradient(145deg,#39587c,#21192f,#854663)'
  el.textContent = t.background === 'video' ? '▶' : t.background === 'image' ? '▧' : 'Aa'
  el.style.color = t.color
}
function fillList() {
  $('profiles').replaceChildren(...profiles.map((p,i) => {
    const b = document.createElement('button')
    const tile = document.createElement('span')
    tile.className = 'swatch'
    swatch(tile,p.theme)
    const title = document.createElement('span')
    title.textContent = p.name
    if (applied === p) {
      const small = document.createElement('small')
      small.textContent = 'Aplicado'
      title.append(small)
    }
    b.append(tile,title)
    b.setAttribute('aria-pressed', i === selected)
    b.onclick = () => {
      if (i !== selected) { selectProfile(i); dirty() }
    }
    return b
  }))
  $('delete').disabled = profiles.length === 1
  $('copy').disabled = $('create').disabled = profiles.length >= 100
}
function selectProfile(i) {
  selected = i
  $('profileName').value = profiles[i].name
  fillList()
  load(profiles[i].theme)
}
function update() {
  Object.assign(profiles[selected], { name:$('profileName').value, theme:read() })
  fillList()
  preview()
  dirty()
}
function add(copy) {
  const name = uniqueName(profiles, copy ? profiles[selected].name + ' · cópia' : 'Novo perfil')
  profiles.push({ name, theme:copy ? read() : { ...defaults } })
  selectProfile(profiles.length - 1)
  tab('visual')
  $('profileName').select()
  dirty()
}
function confirmAction(question, details) {
  $('question').textContent = question
  $('details').textContent = details
  const dialog = $('confirm')
  dialog.returnValue = ''
  dialog.showModal()
  return new Promise(resolve => { dialog.onclose = () => resolve(dialog.returnValue === 'ok') })
}
$('create').onclick = () => add(false)
$('copy').onclick = () => add(true)
$('delete').onclick = async () => {
  if (profiles.length <= 1 || !await confirmAction('Excluir este perfil?', 'A exclusão de “' + profiles[selected].name + '” será efetivada ao salvar.')) return
  profiles.splice(selected,1)
  selectProfile(Math.min(selected, profiles.length-1))
  dirty()
}
selectProfile(selected)
if (failed) status('Verifique o arquivo selecionado.')
api.fonts().then(list => {
  const selected = $('font').value
  const names = new Set([selected, defaults.font, 'Arial','Georgia','Verdana','Tahoma','Calibri', ...list])
  $('font').replaceChildren(...[...names].sort().map(name => new Option(name)))
  $('font').value = selected
})
document.querySelector('.scroll form').onsubmit = e => e.preventDefault()
document.querySelector('.scroll form').oninput = event => {
  if (event.target.id === 'background') { media = ''; failed = false }
  update()
}
$('choose').onclick = async () => {
  const url = await api.choose($('background').value)
  if (url) { media = url; failed = false; update() }
}
$('reset').onclick = () => { load(defaults); update() }
$('save').onclick = async () => {
  if (saving) return
  saving = true
  $('save').disabled = true
  try {
    profiles[selected].theme = read()
    const next = library({ active:selected, profiles })
    if (!await api.save(next)) throw Error()
    applied = profiles[selected]
    profiles.forEach(p => { p.name = p.name.trim() })
    fillList()
    status('Visual salvo e aplicado.')
  } catch (e) {
    status(e.message === 'Use nomes distintos' ? 'Use nomes únicos e não vazios.' :
      'Verifique a mídia de cada perfil e tente salvar de novo.')
  } finally { saving = false; $('save').disabled = failed }
}

async function refreshInfo() {
  const first = !info
  info = await api.control('info')
  if (first) $('follow').checked = info.follow
  $('live').textContent = info.status
  $('hide').disabled = !info.enabled
  const current = info.displays.find(d => d.available && d.id === info.id)
  const key = JSON.stringify([info.id,info.displays])
  if (lastDisplays !== key) {
    lastDisplays = key
    display(current?.bounds)
    $('monitor').replaceChildren(new Option('Selecione uma tela',''),...info.displays.map(d => {
      const o = new Option(d.label + ' · ' + d.width + ' × ' + d.height, d.id)
      o.disabled = !d.available
      return o
    }))
    $('monitor').options[0].disabled = true
    $('monitor').value = current ? String(info.id) : ''
  }
  $('activate').disabled = !current || info.enabled
  $('pattern').disabled = !current || info.enabled
  $('connectionMode').textContent = info.direct ? 'Conexão direta · porta ' + info.port :
    'Servidor local do Motion · porta 4173. Para testar esse servidor, deixe o token em branco.'
  $('bridge').hidden = !info.direct
  if (!$('port').value && document.activeElement !== $('port')) $('port').value = info.port
}
async function control(action,value) {
  await api.control(action,value)
  await refreshInfo()
}
$('monitor').onchange = () => control('monitor',Number($('monitor').value))
for (const action of ['activate','hide','pattern']) $(action).onclick = () => control(action)
for (const action of ['connect','test','import','bridge']) $(action).onclick = async () => {
  if (action === 'bridge' && !await confirmAction('Esquecer a conexão?', 'O Motion precisará do servidor local em execução.')) return
  $('apiResult').textContent = 'Consultando…'
  $(action).disabled = true
  try {
    const result = await api.control(action,{ port:Number($('port').value), token:$('token').value, follow:$('follow').checked })
    $('apiResult').textContent = result.message
    if (result.ok && ['connect','bridge'].includes(action)) $('token').value = ''
    if (result.patch) {
      $('api').hidePopover()
      load(normalizeTheme({ ...read(), ...result.patch }))
      update()
      status(result.message)
      tab('visual')
    }
    await refreshInfo()
  } catch { $('apiResult').textContent = 'Não foi possível concluir a operação.' }
  finally { $(action).disabled = false }
}
await refreshInfo()
setInterval(refreshInfo,1500)
