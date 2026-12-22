// Start an isolated synthetic Holyrics and exercise the same browser path as --live.
const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const { createServer } = require('node:http')
const { once } = require('node:events')
const assert = require('node:assert/strict')

async function verify() {
  let number = 1, black = false, failed = false
  const api = createServer((req, res) => {
    if (failed) return res.writeHead(503).end()
    const data = req.url.startsWith('/api/GetCurrentPresentation?') ? {
      id: 'local', name: 'Teste', type: 'song', slide_type: 'default',
      slide_number: number, total_slides: 2,
      slides: [{ number: 1, text: 'Um' }, { number: 2, text: 'Dois' }]
    } : black && req.url.startsWith('/api/GetF10?')
    res.end(JSON.stringify({ status: 'ok', data }))
  })
  api.listen(0, '127.0.0.1')
  await once(api, 'listening')
  const child = spawn(process.execPath, ['src/server.js', '--live'], {
    env: { ...process.env, HOLYRICS_PORT: api.address().port, HOLYRICS_TOKEN: 'synthetic' },
    windowsHide: true, stdio: ['ignore','pipe','inherit']
  })
  let browser
  try {
    await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(() => {
      throw Error('Porta 4173 indisponível ou falha na inicialização')
    })])
    browser = await chromium.launch({ channel: 'msedge' })
    const page = await browser.newPage()
    page.setDefaultTimeout(4000)
    await page.goto('http://127.0.0.1:4173/')
    assert.equal(await page.locator('nav').isHidden(), true)
    const active = text => page.locator('.line.active', { hasText: text }).waitFor()
    await active('Um')
    const first = await page.locator('.active').elementHandle()
    await page.waitForTimeout(800)
    assert.ok(await first.evaluate(el => el.isConnected))
    number = 2
    await active('Dois')
    black = true
    await page.getByText('Tela preta', { exact: true }).first().waitFor()
    assert.equal(await page.locator('.line').count(), 0)
    black = false
    await active('Dois')
    failed = true
    await page.getByText('HTTP 503').waitFor()
    failed = false
    await active('Dois')
    console.log('OK • API sintética → adaptador → prévia → F10 → erro → recuperação')
  } finally {
    child.kill()
    api.closeAllConnections()
    api.close()
    await browser?.close()
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1 })
