const { create } = require('../server/main.cts')
const assert = require('node:assert/strict')
const server = create({
  dbFile: ':memory:',
  key: '',
  accounts: { clientId: 'test.apps.googleusercontent.com', url: 'postgresql://127.0.0.1:1/test' },
})
;(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const root = 'http://127.0.0.1:' + server.address().port
  try {
    const response = await fetch(root + '/api/health')
    const cookie = response.headers.get('set-cookie').split(';')[0]
    const health = await response.json()
    assert(health.google && !health.student)
    const { nonce } = await (await fetch(root + '/api/auth/challenge', { headers: { cookie } })).json()
    assert.equal(nonce.length, 64)
    const post = (path, body, origin = root) =>
      fetch(root + '/api/' + path, {
        method: 'POST',
        headers: { cookie, origin, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    const forged = { credential: 'not.a.valid.token', nonce }
    assert.equal((await post('auth/google', forged, 'https://invalid.example')).status, 403)
    assert.equal((await post('auth/google', forged)).status, 401)
    assert.equal((await post('auth/google', forged)).status, 401)
    assert.equal((await post('runs', { task: 1, array: [-3, -1] })).status, 200)
    assert.equal((await post('auth/logout', {})).status, 200)
    console.log('Guest works without Neon. Invalid Google token, nonce replay and bad origin rejected.')
  } finally {
    server.close()
  }
})()
