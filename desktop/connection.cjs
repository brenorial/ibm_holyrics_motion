const { safeStorage, app } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { adapter, checkConnection, readSlideTheme, readThemes } = require('../src/holyrics.js')
const { fromHolyrics } = require('./import.js')

module.exports = async function connection() {
  const file = path.join(app.getPath('userData'), 'connection.json')
  let saved, read
  let themes = new Map(), refreshAt = 0
  if (fs.existsSync(file)) {
    try {
      const { port, secret, follow } = JSON.parse(fs.readFileSync(file,'utf8'))
      const decrypted = await safeStorage.decryptStringAsync(Buffer.from(secret, 'base64'))
      saved = { port, follow:follow === true, token: decrypted.result }
      read = adapter(saved)
    } catch { read = async () => ({ visible: false, reason: 'Configuração indisponível' }) }
  }
  async function packet(ratio) {
    if (read) {
      const options = saved
      const state = await read()
      if (options?.follow && state.themeId && options === saved) {
        if (Date.now() >= refreshAt) {
          refreshAt = Date.now() + 30000
          // A lista de temas nunca deve atrasar a retirada das letras.
          readThemes(options).catch(() => new Map()).then(map => {
            if (saved === options) themes = map
          })
        }
        const item = themes.get(state.themeId)
        if (item) return { live:true, interval:250, state, patch:fromHolyrics(item, ratio) }
      }
      return { live: true, interval: 250, state }
    }
    const response = await fetch('http://127.0.0.1:4173/state', {
      redirect: 'error', signal: AbortSignal.timeout(1500)
    })
    if (!response.ok) throw Error()
    return response.json()
  }
  async function configure(action, input, ratio) {
    try {
      const port = Number(input.port)
      const token = input.token?.trim() || (saved?.port === port && saved.token)
      if (action === 'bridge') {
        if (fs.existsSync(file)) fs.unlinkSync(file)
        saved = read = undefined
        themes.clear()
        return { ok:true, message:'Servidor local selecionado.' }
      }
      if (!token) {
        if (!read && action === 'test' && !input.token) {
          const sample = await packet()
          if (!sample.live) return { message:'Simulador em execução.' }
          return { ok:true, message:sample.state.visible ? 'Servidor local recebendo música.' :
            'Servidor local · ' + sample.state.reason }
        }
        return { message:'Informe o token local para esta operação.' }
      }
      const options = { port, token, follow:input.follow === true }
      if (action === 'import') {
        const item = await readSlideTheme(options)
        if (!item) return { message:'Apresente uma música com tema disponível.' }
        const patch = fromHolyrics(item, ratio)
        if (!Object.keys(patch).length) return { message:'Tema sem campos compatíveis.' }
        return { ok:true, patch, message:patch.background ? 'Tema importado na prévia.' : 'Estilo importado. Fundo local mantido.' }
      }
      await checkConnection(options)
      let nextThemes = new Map()
      if (options.follow) {
        try { nextThemes = await readThemes(options) }
        catch { return { message:'Libere GetThemes ou desmarque o acompanhamento do tema.' } }
      }
      if (action === 'connect') {
        if (!await safeStorage.isAsyncEncryptionAvailable()) return { message:'Proteção local indisponível.' }
        const secret = (await safeStorage.encryptStringAsync(token)).toString('base64')
        fs.writeFileSync(file + '.tmp', JSON.stringify({ port, secret, follow:options.follow }))
        fs.renameSync(file + '.tmp', file)
        saved = options
        themes = nextThemes
        refreshAt = Date.now() + 30000
        read = adapter(saved)
        return { ok:true, message:'Conexão direta salva.' }
      }
      return { ok:true, message:'Conexão válida nas quatro leituras.' }
    } catch {
      return { message:action === 'import' ? 'Verifique o token e a permissão GetThemes.' :
        'Falha ao conectar. Confira porta, token e permissões.' }
    }
  }
  return { packet, configure, info: () => ({ direct:!!read, port:saved?.port ?? 8091, follow:!!saved?.follow }) }
}
