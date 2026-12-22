const assert = require('node:assert/strict')

// Exercita o editor em perfil de teste, separado das configurações do operador.
module.exports = async (editor, win) => {
  assert.equal(editor.isVisible(), false)
  if (process.argv.includes('--preview')) {
    await editor.webContents.executeJavaScript(`(async () => {
      const input = id => document.getElementById(id)
      for (let i=0; i<60 && !input('font').value; i++) await new Promise(r => setTimeout(r,50))
      input('reset').click()
      input('save').click()
      for (let i=0; i<60 && input('save').disabled; i++) await new Promise(r => setTimeout(r,50))
      document.querySelector('[data-tab=motion]').click()
    })()`)
    await new Promise(r => setTimeout(r,1100))
    const preview = await editor.webContents.capturePage(undefined, { stayHidden:true })
    require('node:fs').writeFileSync(require('node:path').join(require('node:os').tmpdir(),'hm-admin-test.png'),preview.toPNG())
  }
  const result = await editor.webContents.executeJavaScript(`(async () => {
    const input = id => document.getElementById(id)
    for (let i=0; i<60 && !input('font').value; i++) await new Promise(r => setTimeout(r,50))
    input('reset').click()
    input('font').add(new Option('Georgia'))
    input('font').value = 'Georgia'
    input('size').value = '125'
    input('background').value = 'solid'
    input('first').value = '#123456'
    input('first').dispatchEvent(new Event('input', { bubbles:true }))
    input('save').click()
    for (let i=0; i<60 && input('save').disabled; i++) await new Promise(r => setTimeout(r,50))
    return [input('status').textContent, (await window.editor.read()).theme.size]
  })()`)
  assert.deepEqual(result, ['Visual salvo e aplicado.', 125])
  const style = await win.webContents.executeJavaScript(`[
    getComputedStyle(document.querySelector('section')).backgroundColor,
    getComputedStyle(document.querySelector('#stage')).getPropertyValue('--font')
  ]`)
  assert.equal(style[0], 'rgb(18, 52, 86)')
  assert.match(style[1], /Georgia/)
  const interaction = await editor.webContents.executeJavaScript(`(async () => {
    const $ = id => document.getElementById(id)
    const count = () => $('profiles').children.length
    const n = count()
    $('create').click()
    $('copy').click()
    const created = count() === n+2
    $('delete').click()
    $('accept').click()
    for (let i=0; i<40 && count()!==n+1; i++) await new Promise(r => setTimeout(r,50))
    const removed = count() === n+1
    const b = document.querySelector('[data-tab=motion]')
    b.click()
    const change = (k,v) => {
      $(k).value = v
      $(k).dispatchEvent(new Event('input',{bubbles:true}))
    }
    change('effect','tunnel')
    change('duration',760)
    change('before',0)
    $('next').click()
    const moved = document.body.classList.contains('is-3d') &&
      $('column').style.getPropertyValue('--scroll-ms') === '760ms' &&
      document.querySelector('.line.above').style.opacity === '0'
    await Promise.all($('stage').getAnimations({subtree:true}).map(a => a.finished.catch(() => {})))
    const stage = $('stage').getBoundingClientRect()
    const line = document.querySelector('.line.active').getBoundingClientRect()
    if (Math.abs(stage.y + stage.height/2 - line.y - line.height/2) > 3 || !line.height) throw Error('Alinhamento 3D '+JSON.stringify({ stage,line }))
    const saved = await window.editor.read()
    $('profiles').children[0].click()
    return [created,removed,moved,saved.profiles.length===n,$('effect').value]
  })()`)
  assert.deepEqual(interaction,[true,true,true,true,'column'])
  const checkTools = () => editor.webContents.executeJavaScript(`(() => {
    const $ = id => document.getElementById(id)
    const draft = $('profileName').value
    const buttons = document.querySelectorAll('header #tools button')
    if (buttons.length !== 2 || $('tabs').children.length !== 2) return false
    for (const button of buttons) {
      button.click()
      const panel = $(button.getAttribute('popovertarget'))
      const rect = panel.getBoundingClientRect()
      if (!panel.matches(':popover-open') || rect.bottom > innerHeight || rect.right > innerWidth ||
          rect.top < button.getBoundingClientRect().bottom || $('motion').hidden) return false
      panel.querySelector('.dismiss').click()
      if (panel.matches(':popover-open')) return false
    }
    return draft === $('profileName').value
  })()`)
  assert.ok(await checkTools())
  const size = editor.getSize()
  editor.setSize(680,610)
  await new Promise(r => setTimeout(r,200))
  assert.ok(await checkTools())
  editor.setSize(...size)
  console.log('OK • menus superiores em duas larguras • aba e perfil preservados')
  console.log('OK • prévia isolada • criação, cópia, exclusão, troca e movimento 3D')
  console.log('OK • editor oculto • fonte, tamanho, cor de fundo e aplicação no painel')
}
