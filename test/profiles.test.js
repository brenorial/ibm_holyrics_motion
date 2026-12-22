import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { library, initialLibrary, uniqueName } from '../desktop/profiles.js'
import { normalizeTheme } from '../desktop/theme.js'
import { fromHolyrics } from '../desktop/import.js'
import { checkConnection, readSlideTheme } from '../src/holyrics.js'

test('migração conserva o vídeo e a fonte do operador junto aos cinco modelos', () => {
  const media = 'file:///C:/Clipes/fundo.mp4'
  const book = initialLibrary({ font:'Cera Pro', weight:600, background:'video', media })
  assert.deepEqual(book.profiles.map(p => p.name), [
    'Meu painel','Minimalista','Cinematográfico','Candlelight','Apple Music Style','Clássico'
  ])
  assert.equal(book.profiles[0].theme.media,media)
  assert.equal(book.profiles[0].theme.font,'Cera Pro')
  assert.equal(book.profiles[0].theme.weight,600)
  assert.deepEqual(library(JSON.parse(JSON.stringify(book)), new Set([media])),book)
  assert.throws(() => library(book,new Set()))
})

test('rejeita seleção inválida, nomes ambíguos e arquivos remotos', () => {
  const book = initialLibrary()
  assert.equal(uniqueName(book.profiles,'Minimalista'),'Minimalista 2')
  assert.throws(() => library({ ...book,active:100 }))
  book.profiles[1].name = ' MEU PAINEL '
  assert.throws(() => library(book))
  assert.equal(normalizeTheme({ background:'image',media:'https://example.com/bg.jpg' }).media,'')
})

test('limita a duração, o espaçamento e a opacidade, com efeito seguro por padrão', () => {
  const theme = normalizeTheme({ duration:0, before:-1, nextOpacity:200, leading:300, effect:'x' })
  assert.deepEqual([theme.duration,theme.before,theme.nextOpacity,theme.leading,theme.effect],
    [100,0,100,200,'column'])
})

test('importação converte o fundo sólido e conserva a mídia para referências da biblioteca', () => {
  assert.deepEqual(fromHolyrics({background:{type:'color',id:'abc123'}},1.77),
    { first:'#abc123',background:'solid',media:'' })
  const patch = fromHolyrics({background:{type:'my_video',id:'32'},font:{bold:true,color:'#fefff0',
    name:'Calibri',size:7,line_spacing:.2}, align:{horizontal:'right'}},16/9)
  assert.deepEqual(patch,{font:'Calibri',weight:700,size:100,leading:120,color:'#fefff0',align:'right'})
})

test('teste de conexão verifica quatro permissões e associa o tema pelo número, sem escrever', async t => {
  const calls = []
  let denied = false
  const server = createServer((req,res) => {
    assert.equal(req.method,'POST')
    const action = new URL(req.url,'http://localhost').pathname.slice(5)
    calls.push(action)
    if (denied && action === 'GetF8') return res.writeHead(401).end('{}')
    const data = action === 'GetCurrentPresentation' ? {
      type:'song', slide_number:2, slides:[{number:2,theme_id:'b'},{number:1,theme_id:'a'}]
    } : action === 'GetThemes' ? [{id:'a'},{id:'b'}] : false
    res.end(JSON.stringify({ status:'ok',data }))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(() => {server.close(); server.closeAllConnections()})
  const options = { port:server.address().port,token:'synthetic' }
  await checkConnection(options)
  assert.deepEqual(calls.sort(),['GetCurrentPresentation','GetF10','GetF8','GetF9'])
  assert.deepEqual(await readSlideTheme(options),{id:'b'})
  denied = true
  await assert.rejects(checkConnection(options))
})
