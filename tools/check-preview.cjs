// Optional development check. Run against the simulator with Playwright and Edge.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')

async function sampleGpu(session) {
  const { processInfo } = await session.send('SystemInfo.getProcessInfo')
  const gpu = processInfo.find(p => p.type.toLowerCase() === 'gpu')
  if (!gpu || process.platform !== 'win32') return []
  const { stdout } = await promisify(execFile)('powershell.exe', ['-NoProfile', '-Command', `
    1..4 | ForEach-Object {
      $engines = Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine |
        Where-Object { $_.Name -like 'pid_${Number(gpu.id)}_*' }
      if ($engines) { ($engines | Measure-Object UtilizationPercentage -Maximum).Maximum }
      Start-Sleep -Milliseconds 800
    }`], { windowsHide: true })
  return stdout.trim().split(/\s+/).filter(Boolean).map(Number)
}

async function verify() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const session = await page.context().newCDPSession(page)
    await session.send('Performance.enable')
    await page.goto('http://127.0.0.1:4173/')
    const active = page.locator('.line.active')
    const click = key => page.locator('[data-action="' + key + '"]').click({ timeout: 3000 })
    await active.waitFor({ timeout: 4000 })
    const first = await active.innerText()
    const measure = async () => Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m => [m.name,m.value]))
    const start = await measure()
    const system = await browser.newBrowserCDPSession()
    const gpuSamples = sampleGpu(system).catch(() => [])
    for (const mode of ['column','space','tunnel']) {
      await page.selectOption('#effect', mode)
      await click('next')
      assert.notEqual(await active.innerText(), first)
      await click('next')
      assert.equal(await active.innerText(), first)
      await click('prev')
      await click('prev')
      await page.waitForTimeout(700)
      const box = await active.boundingBox()
      const stage = await page.locator('#stage').boundingBox()
      assert.ok(Math.abs(box.y + box.height / 2 - stage.y - stage.height / 2) < 3, mode)
    }
    for (const key of ['black','offline','end','verse','video']) {
      await click(key)
      assert.equal(await active.count(), 0)
      await click('resume')
      assert.equal(await active.innerText(), first)
    }
    await click('switch')
    assert.equal(await page.locator('#position').innerText(), 'Slide 1 de 3')
    assert.deepEqual(errors, [])
    const end = await measure()
    const gpu = (await system.send('SystemInfo.getInfo')).gpu
    console.log({ seconds: end.Timestamp - start.Timestamp, taskSeconds: end.TaskDuration - start.TaskDuration,
      heapMB: end.JSHeapUsedSize / 1e6, compositor: gpu.featureStatus.gpu_compositing,
      gpuMaxEnginePercent: await gpuSamples })
  } finally {
    await browser.close()
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1 })
