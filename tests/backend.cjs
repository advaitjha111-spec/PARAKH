const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {once} = require('node:events')
const {DatabaseSync} = require('node:sqlite')
const {create} = require('../server/main.cts')

async function check() {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'parakh-check-'))
  const dbFile = path.join(dir, 'check.db')
  let server, base
  async function start() {
    server = create({dbFile, key:''})
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    base = 'http://127.0.0.1:' + server.address().port
  }
  const stop = () => new Promise(resolve => server.close(resolve))
  try {
    await start()
    const ready = await fetch(base + '/readyz')
    assert.equal(ready.status, 200)
    assert.equal(ready.headers.get('set-cookie'), null)
    assert.deepEqual(await ready.json(), {ready:true})
    const session = await fetch(base + '/api/health')
    const cookie = session.headers.get('set-cookie').split(';')[0]
    const input = {task:1, array:[-4,-2]}
    const response = await fetch(base + '/api/runs', {
      method:'POST', headers:{cookie,'Content-Type':'application/json'},
      body:JSON.stringify(input)
    })
    assert.equal(response.status, 200)
    const run = await response.json()
    assert.ok(run.id && run.fail)
    await stop()
    await start()
    const url = base + '/api/history/' + run.id
    const restored = await fetch(url, {headers:{cookie}})
    assert.equal(restored.status, 200)
    assert.deepEqual((await restored.json()).array, input.array)
    assert.equal((await fetch(url)).status, 404)
    const fixture = new DatabaseSync(dbFile)
    try { fixture.exec('ALTER TABLE attempt RENAME TO unavailable') }
    finally { fixture.close() }
    const down = await fetch(base + '/readyz')
    assert.equal(down.status, 503)
    assert.deepEqual(await down.json(), {ready:false})
    console.log('Readiness, database failure, restart persistence and session isolation passed')
  } finally {
    if (server?.listening) await stop()
    fs.rmSync(dir, {recursive:true,force:true})
  }
}
check().catch(error => {console.error(error);process.exitCode=1})
