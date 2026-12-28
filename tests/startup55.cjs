const assert = require('node:assert/strict')
const {prepareQuota} = require('../server/quota.cts')
const {hosted} = require('../server/hosted.cts')
const {once} = require('node:events')
const http = require('node:http')

async function test() {
  let creates = 0, increments = 0
  const gate = Promise.withResolvers()
  const reserve = prepareQuota({async query(sql) {
    if (sql.startsWith('CREATE')) {
      if (++creates === 1) throw Error('database offline')
      return gate.promise
    }
    if (++increments === 3) throw Error('increment result lost')
    return {rows:[{}]}
  }}, 5)
  const env = {RENDER:'true', PARAKH_ORIGIN:'https://lab.example.org', PARAKH_DB:require('node:path').resolve(require('node:os').tmpdir(),require('node:crypto').randomUUID()+'.db'),
    SARVAM_DAILY_CALLS:'5', SARVAM_API_KEY:'fixture', GOOGLE_CLIENT_ID:'fixture', DATABASE_URL:'postgresql://localhost:1/offline',
    SARVAM_VOICE_API_KEY:'fixture', SARVAM_VOICE_ORG_ID:'fixture', SARVAM_VOICE_WORKSPACE_ID:'fixture', SARVAM_VOICE_APP_ID:'fixture'}
  const app = hosted(env, async()=>assert.fail('external request'), reserve)
  app.listen(0, '127.0.0.1')
  await once(app,'listening')
  async function get(path) {
    const req = http.get({host:'127.0.0.1',port:app.address().port,headers:{host:'lab.example.org'},path,signal:AbortSignal.timeout(3000)})
    const [res] = await once(req,'response')
    assert.equal(res.statusCode,200)
    let body = ''
    for await (const part of res) body += part
    return body
  }
  try {
    assert.equal(JSON.parse(await get('/api/health')).liveViva,true)
    assert.ok(!Object.keys(require.cache).some(p=>/esbuild-wasm|google-auth-library/.test(p)))
    assert.equal(creates,0)
    await assert.rejects(reserve(),/offline/)
    const pending = Promise.all([reserve(),reserve()])
    await get('/readyz')
    await get('/')
    assert.equal(creates,2)
    assert.equal(increments,0)
    gate.resolve()
    assert.deepEqual(await pending,[true,true])
    await assert.rejects(reserve(),/result lost/)
    assert.equal(increments,3)
    console.log('Hosted startup, voice worker, quota recovery and concurrent readiness passed')
  } finally {
    gate.resolve()
    await new Promise(resolve=>app.close(resolve))
    for (const suffix of ['', '-wal', '-shm']) require('node:fs').rmSync(env.PARAKH_DB+suffix,{force:true})
  }
}
test().catch(error=>{console.error(error);process.exitCode=1})
