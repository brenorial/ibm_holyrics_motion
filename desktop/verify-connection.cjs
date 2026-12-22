const assert = require('node:assert/strict')
const { createServer } = require('node:http')
const { once } = require('node:events')
const { app } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const connection = require('./connection.cjs')

// Somente no diretório de teste do Electron, sem token da instalação real.
module.exports = async () => {
  assert.ok(app.getPath('userData').endsWith('Holyrics Motion Check'))
  const token = 'synthetic-test-only'
  const song = { id:'test', type:'song', slide_type:'default', slide_number:1, total_slides:1,
    slides:[{number:1,text:'Teste',theme_id:'tema'}] }
  let denied = false
  const server = createServer((req,res) => {
    const url = new URL(req.url,'http://localhost')
    if (url.searchParams.get('token') !== token || (denied && url.pathname === '/api/GetThemes')) {
      return res.writeHead(401).end('{}')
    }
    const data = url.pathname === '/api/GetCurrentPresentation' ? song :
      url.pathname === '/api/GetThemes' ? [{id:'tema',font:{name:'Georgia',bold:true}}] : false
    res.end(JSON.stringify({status:'ok',data}))
  })
  server.listen(0, '127.0.0.1')
  await once(server,'listening')
  const config = { port:server.address().port, token, follow:true }
  const direct = await connection()
  try {
    assert.ok((await direct.configure('connect',config)).ok)
    const file = path.join(app.getPath('userData'),'connection.json')
    assert.equal(fs.readFileSync(file,'utf8').includes(token),false)
    assert.equal((await direct.packet(1)).patch.font,'Georgia')
    const restored = await connection()
    assert.equal((await restored.packet(1)).state.visible,true)
    assert.equal(JSON.stringify(restored.info()).includes(token),false)
    denied = true
    assert.ok(!(await restored.configure('connect',config)).ok)
    assert.equal((await restored.packet(1)).state.visible,true)
    console.log('OK • conexão direta sintética • tema, proteção local, reabertura e permissão negada')
  } finally {
    await direct.configure('bridge',config)
    server.closeAllConnections()
    server.close()
  }
}
