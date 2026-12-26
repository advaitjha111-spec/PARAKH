// No real Google account required. Only test processes inject the verifier.
const { create } = require('../server/main.cts')
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const { randomUUID } = require('node:crypto')
const { Client } = require('pg')
const live = process.argv.includes('--neon')
const root = 'http://127.0.0.1'
const prefix = 'fixture-' + randomUUID()
let server, base, account
async function start() {
  server = create({
    dbFile: ':memory:',
    key: 'mock',
    accounts: {
      url: process.env.DATABASE_URL,
      clientId: 'fixture',
      verify: async (token) => {
        const [user, n] = token.split('.')
        if (!['one', 'two'].includes(user)) throw Error()
        return { sub: prefix + user, name: 'Test ' + user, nonce: n }
      },
    },
    request: async (url, opts) => {
      const input = JSON.parse(JSON.parse(opts.body).messages[1].content)
      return Response.json({
        choices: [
          {
            message: {
              content: input.answer
                ? JSON.stringify({
                    level: 'partial',
                    feedback: 'Review this step.',
                    question: 'Which index was returned?',
                    step: 1,
                  })
                : 'Why did the program stop?',
            },
          },
        ],
      })
    },
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  base = root + ':' + server.address().port
}
const stop = () => new Promise((ok) => server.close(ok))
async function send(ctx, path, data, session) {
  const headers = { Origin: base }
  if (session) headers['X-Parakh-Session'] = session
  return ctx.request.post(base + '/api/' + path, { headers, data })
}
const get = async (ctx, path) => (await ctx.request.get(base + '/api/' + path)).json()
async function login(ctx, user) {
  const { nonce } = await get(ctx, 'auth/challenge')
  const res = await send(ctx, 'auth/google', { nonce, credential: user + '.' + nonce })
  assert.equal(res.status(), 200)
  return (await get(ctx, 'health')).student
}
;(async () => {
  if (!live || !process.env.DATABASE_URL) throw Error('Requires --neon and a test database')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await start()
    const a = await browser.newContext(),
      b = await browser.newContext(),
      c = await browser.newContext()
    for (const ctx of [a, b, c]) await get(ctx, 'health')
    const guestRun = { task: 1, array: [-2, -1] }
    assert.equal((await send(a, 'runs', guestRun)).status(), 200)
    const { nonce } = await get(a, 'auth/challenge')
    assert.equal((await send(b, 'auth/google', { nonce, credential: 'one.' + nonce })).status(), 401)
    assert.equal((await send(a, 'auth/google', { nonce, credential: 'one.wrong' })).status(), 401)
    assert.equal((await send(a, 'auth/google', { nonce, credential: 'one.' + nonce })).status(), 401)
    account = await login(a, 'one')
    assert.equal(account.runs.length, 0)
    assert.equal((await send(a, 'runs', guestRun)).status(), 409)
    const p = await a.newPage()
    p.setDefaultTimeout(12000)
    await p.goto(base + '/lab')
    await p.waitForSelector('#avatar[aria-label="Profile · Test one"]')
    await p.fill('#values', '5,5,5')
    const waiting = p.waitForResponse((r) => r.url().endsWith('/api/runs'))
    await p.click('.controls button[type=submit]')
    const r = await waiting
    assert.equal(r.status(), 200)
    const { id } = await r.json()
    const params = { id, language: 'English' }
    const next = async (data) => (await send(a, 'viva', { ...params, ...data }, account.session)).json()
    const q = await next({})
    const f = await next({ ticket: q.ticket, answer: 'It stopped at the first hit.' })
    assert((await next({ ticket: f.ticket, answer: 'The middle index.' })).done)
    await stop()
    await start()
    const restored = (await get(a, 'health')).student
    assert.equal(restored.runs[0].id, id)
    assert.equal(restored.vivas.length, 2)
    const same = await login(b, 'one')
    assert.equal(same.runs[0].id, id)
    assert.equal(same.progress[0].highest, 1)
    assert.equal(
      (await send(b, 'runs', { task: 0, array: [5, 8], target: 5, round: 2 }, same.session)).status(),
      200,
    )
    const other = await login(c, 'two')
    assert.equal(other.runs.length, 0)
    assert.equal((await c.request.get(base + '/api/history/' + id)).status(), 404)
    assert.equal((await send(c, 'viva', params, other.session)).status(), 404)
    await p.goto(base + '/dashboard')
    await p.waitForSelector('#avatar[aria-label="Profile · Test one"]')
    await p.click('#avatar')
    await p.waitForSelector('#cloudHistory button')
    await p.getByText('Sign out', { exact: true }).click()
    await p.waitForSelector('#avatar[aria-label=Profile]')
    assert.equal((await get(a, 'health')).student, null)
    assert.equal((await a.request.get(base + '/api/history/' + id)).status(), 404)
    assert.equal((await send(a, 'runs', guestRun, account.session)).status(), 409)
    assert.equal((await send(a, 'runs', guestRun)).status(), 200)
    console.log(
      'PASS Neon restart, Google verifier fixture, guest separation, cross-device progress, Viva, round 2, logout, stale tab and isolation',
    )
  } finally {
    await browser.close()
    if (server?.listening) await stop()
    if (process.env.MIGRATE_URL) {
      const u = new URL(process.env.MIGRATE_URL)
      u.search = '?sslmode=verify-full'
      const db = new Client({ connectionString: u.toString() })
      await db.connect()
      const result = await db.query('DELETE FROM parakh.students WHERE google_sub IN ($1,$2)', [
        prefix + 'one',
        prefix + 'two',
      ])
      console.log('Removed synthetic accounts', result.rowCount)
      await db.end()
    }
  }
})().catch((e) => {
  console.error(
    e.name,
    e.code || '',
    e.stack
      .split('\n')
      .filter((l) => l.includes('accounts.cjs'))
      .slice(0, 3),
  )
  process.exitCode = 1
})
