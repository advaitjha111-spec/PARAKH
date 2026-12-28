const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const hosted = process.argv.includes('--hosted')
const live = hosted || process.argv.includes('--live')
if (live) assert((hosted || process.env.SARVAM_API_KEY) && process.env.VIVA_WAV)
let calls = 0
const server = hosted ? null : require('../server/main.cts').create({
  dbFile: ':memory:',
  ...(live
    ? {}
    : {
        key: 'mock',
        request: async (url, opts) => {
          if (url.endsWith('/v2/dictate'))
            return Response.json({transcript:'It stops at the first match it sees',text:'It stops at the first match it sees.',degraded:null})
          if (url.endsWith('/speech-to-text'))
            return Response.json({ transcript: 'It stops at the first match it sees.' })
          const input = JSON.parse(JSON.parse(opts.body).messages[1].content)
          calls++
          const content = !input.answer
            ? 'Why did the search stop?'
            : JSON.stringify({
                step: 1,
                level: 'partial',
                observation: input.answer,
                feedback: 'Compare the two positions.',
                question: 'Which index was checked?',
              })
          return Response.json({ choices: [{ message: { content } }] })
        },
      }),
})
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      ...(live ? ['--use-file-for-fake-audio-capture=' + process.env.VIVA_WAV] : []),
    ],
  })
  try {
    if (server) await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
    const p = await browser.newPage({ viewport: { width: 1020, height: 615 }, reducedMotion: 'reduce' })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(live ? 44000 : 4500)
    const root = hosted ? 'https://parakh-lab-wkzo.onrender.com' : 'http://127.0.0.1:' + server.address().port
    const missing = await p.goto(root + '/unknown-page', {timeout:90000})
    assert.equal(missing.status(), 404)
    assert.equal(await p.innerText('h1'), 'Page not found')
    const bad = await p.request.get(root + '/api/unknown', { headers: { Accept: 'text/html' } })
    assert.equal(bad.status(), 404)
    assert.equal((await bad.json()).error, 'missing')
    await p.click('a[href="/lab"]')
    if(hosted&&(await (await p.request.get(root+'/api/health')).json()).google)await p.click('#continueGuest')
    const run = async () => {
      const r = p.waitForResponse((r) => r.url().endsWith('/api/runs'))
      await p.click('.controls button[type=submit]')
      return (await r).json()
    }
    await p.waitForSelector('#photoInput')
    const pass = await run()
    assert(await p.isHidden('#openViva'))
    const post = (data) => p.request.post(root + '/api/viva', { data, headers: { Origin: root } })
    assert.equal((await post({ id: pass.id, language: 'English' })).status(), 409)
    await p.fill('#values', '5,5,5')
    const { id } = await run()
    await p.waitForSelector('#openViva')
    if (!live) {
      const stranger = await browser.newContext()
      await stranger.request.get(root + '/api/health')
      assert.equal(
        (
          await stranger.request.post(root + '/api/viva', { data: { id, language: 'English' } })
        ).status(),
        404,
      )
      await stranger.close()
      assert.equal(
        (await post({ id, language: 'English', ticket: 'invalid', answer: 'a' })).status(),
        410,
      )
      assert.equal(calls, 0)
    }
    const box = await p.locator('#openViva').boundingBox()
    console.log('Viva button', box)
    await p.click('#openViva')
    await p.click('#vivaEvidence summary')
    assert.match(await p.innerText('#vivaTrace'), /5, 5, 5/)
    await p.click('#vivaEvidence summary')
    if (process.env.VIVA_LANGUAGE) await p.selectOption('#vivaLang', process.env.VIVA_LANGUAGE)
    await p.click('#vivaSend')
    await p.waitForSelector('#vivaAnswer')
    const first = await p.innerText('#vivaPrompt')
    console.log(first)
    await p.click('#vivaMic')
    await p.click('#continueDecision')
    await p.waitForSelector('#vivaMic[aria-pressed=true]')
    if (!live) await p.click('#vivaMic')
    await p.waitForFunction(() => document.querySelector('#vivaAnswer').value.length > 0)
    const spoken = await p.inputValue('#vivaAnswer')
    console.log('Transcript', spoken)
    assert(spoken.length > 10)
    assert.equal(await p.innerText('#vivaHistory'), '')
    await p.fill('#vivaAnswer', spoken + ' The first match is at index 0.')
    const sent = p.waitForRequest((r) => r.url().endsWith('/api/viva'))
    await p.click('#vivaSend')
    const submitted = (await sent).postDataJSON()
    await p.waitForSelector('#vivaHistory b')
    const second = await p.innerText('#vivaPrompt')
    console.log(second)
    assert.notEqual(first.slice(8), second.slice(8))
    for (const width of [320, 390, 1020]) {
      await p.setViewportSize({ width, height: 615 })
      assert(await p.locator('#viva').evaluate((d) => d.scrollWidth <= d.clientWidth))
      if (process.env.VIVA_SHOTS)
        await p.screenshot({ path: process.env.VIVA_SHOTS + '/' + width + '.png' })
    }
    if (!live) assert.equal((await post(submitted)).status(), 410)
    await p.fill(
      '#vivaAnswer',
      process.env.VIVA_SECOND ||
        'The midpoint was index 1. It matches 5 and the immediate return skips the earlier 5 at index 0.',
    )
    await p.click('#vivaSend')
    await p.waitForSelector('#vivaHistory b:nth-of-type(2)')
    console.log(await p.innerText('#vivaHistory'))
    assert.equal(await p.innerText('#vivaTitle'), 'Viva complete')
    await p.click('#vivaSend')
    assert(await p.isHidden('#viva'))
    await p.fill('#values', '5')
    assert(await p.isHidden('#openViva'))
    assert.deepEqual(errors, [])
    console.log('Viva browser passed')
  } finally {
    await browser.close()
    server?.close()
  }
})()
