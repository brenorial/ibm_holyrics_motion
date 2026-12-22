import { normalize } from '../public/state.js'

class ApiFailure extends Error {}

function client({ port, token }) {
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !token?.trim()) {
    throw Error('Defina HOLYRICS_PORT e HOLYRICS_TOKEN para o modo real.')
  }
  async function request(action, params, signal) {
    const url = new URL('http://127.0.0.1:' + port + '/api/' + action)
    url.searchParams.set('token', token.trim())
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    })
    const body = await response.json().catch(() => null)
    if (!response.ok || body?.status === 'error') {
      // Não retransmitir mensagens ou campos arbitrários da API ao navegador.
      const status = response.ok ? 'Erro da API' : 'HTTP ' + response.status
      let detail = ''
      if (body?.error === 'invalid token') detail = 'Token inválido'
      else if (body?.error?.unauthorized_actions) detail = 'Permissão ausente'
      else if ([401, 403].includes(response.status)) detail = 'Verifique token e permissões'
      throw new ApiFailure([status, action, detail].filter(Boolean).join(' · '))
    }
    if (!body) throw Error('JSON')
    return body
  }
  return request
}

export async function checkConnection(options) {
  const request = client(options)
  const signal = AbortSignal.timeout(2500)
  const [item,...flags] = await Promise.all(['GetCurrentPresentation','GetF8','GetF9','GetF10']
    .map(action => request(action, action === 'GetCurrentPresentation' ? { include_slides: true } : {}, signal)))
  if (item.status !== 'ok' || !(item.data === null || typeof item.data?.type === 'string') ||
      flags.some(f => f.status !== 'ok' || typeof f.data !== 'boolean')) throw Error('Contrato inválido')
}

export async function readSlideTheme(options) {
  const request = client(options)
  const signal = AbortSignal.timeout(3500)
  const { data } = await request('GetCurrentPresentation', { include_slides:true }, signal)
  const id = data?.type === 'song' && data.slides?.find(s => s.number === data.slide_number)?.theme_id
  if (!id) return null
  return (await readThemes(options)).get(id) ?? null
}

export async function readThemes(options) {
  const themes = await client(options)('GetThemes', {}, AbortSignal.timeout(3500))
  if (themes.status !== 'ok' || !Array.isArray(themes.data)) throw Error('Temas inválidos')
  return new Map(themes.data.filter(item => typeof item?.id === 'string').map(t => [t.id,t]))
}

export function adapter(options) {
  const { timeout = 1000 } = options
  const request = client(options)
  return async () => {
    const signal = AbortSignal.timeout(timeout)
    try {
      const presentation = await request('GetCurrentPresentation', { include_slides: true }, signal)
      const state = normalize(presentation)
      if (!state.visible) return state
      const flags = await Promise.all(['GetF10', 'GetF9', 'GetF8'].map(key => request(key, {}, signal)))
      const reasons = ['Tela preta', 'Tela vazia', 'Papel de parede']
      for (const [i, flag] of flags.entries()) {
        if (flag?.status !== 'ok' || typeof flag.data !== 'boolean') throw Error('Flag')
        if (flag.data) return { visible: false, reason: reasons[i] }
      }
      if (options.follow) {
        const current = presentation.data.slides.find(s => s.number === state.index + 1)
        if (typeof current?.theme_id === 'string') state.themeId = current.theme_id
      }
      return state
    } catch (error) {
      return { visible: false, reason: error instanceof ApiFailure ?
        error.message : 'API indisponível ou resposta inválida' }
    }
  }
}
