// Opt-in verification for the published, public judging materials. No AI calls.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const root = process.argv[2] || 'https://advaitjha111-spec.github.io/PARAKH/'
async function check() {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage({reducedMotion:'reduce'})
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    for (const lang of ['en','hi']) {
      await page.goto(root+'demo.html?lang='+lang+'&v=62')
      const player = page.locator('video')
      await player.evaluate(async v => {
        v.muted = true
        v.textTracks[0].mode = 'hidden'
        await v.play()
      })
      await page.waitForFunction(lang => {
        const v = document.querySelector('video')
        return v.currentTime > 0.2 && v.textTracks[0].cues?.length === (lang==='en'?43:42)
      },lang)
      const duration = await player.evaluate((v, lang) => {
        if (!v.src.endsWith('/phase62/PARAKH-'+lang+'.mp4') ||
            v.videoWidth !== 1920 || v.videoHeight !== 1080 ||
            v.textTracks[0].language !== lang) throw Error('Unexpected video or captions')
        v.currentTime = v.duration - 1
        return v.duration
      },lang)
      assert(Math.abs(duration-(lang==='en'?90:92)) < 0.5)
      await page.waitForFunction(() => document.querySelector('video').ended)
      console.log(lang, duration, 'seconds, full HD, playback, captions and seek passed')
    }
    for (const [ext,magic] of [['pdf','%PDF'],['pptx','PK']]) {
      const res = await page.request.get(root+'phase59/PARAKH-Judges.'+ext)
      assert.equal(res.status(),200)
      assert.equal((await res.body()).subarray(0,magic.length).toString(),magic)
    }
    await page.goto(root+'phase59/PARAKH-Judges.html')
    await page.evaluate(() => Promise.all(Array.from(document.images, img => img.decode())))
    assert.equal(await page.locator('section.slide').count(),7)
    for (const [width,height] of [[375,667],[1280,720]]) {
      await page.setViewportSize({width,height})
      assert(await page.evaluate(() => Array.from(document.querySelectorAll('main')).every(
        el => el.scrollWidth <= el.clientWidth+2 && el.scrollHeight <= el.clientHeight+2)))
    }
    await page.keyboard.press('End')
    await page.waitForFunction(() => Math.round(scrollY/innerHeight)===6)
    await page.keyboard.press('n')
    assert(await page.isVisible('dialog'))
    assert.deepEqual(errors,[])
    console.log('PDF, PowerPoint and seven-slide deck with keyboard navigation and notes passed')
  } finally { await browser.close() }
}
check().catch(e=>{console.error(e.message);process.exitCode=1})
