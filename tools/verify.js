import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const leagues = JSON.parse(readFileSync('data/league.json'))
const issues = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [768, 1024],
    [320, 660],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    page.setDefaultTimeout(4000)
    page.on('pageerror', (err) => issues.push(err.message))
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) issues.push('Unexpected network request')
    })
    const pick = async (selector) => page.locator(selector).first().click()
    const act = async (action) => pick('[data-do="' + action + '"]')
    const layout = async () => {
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll('main button, main p, main h1, main h2, nav, .lab')]
          .filter((el) => {
            const box = el.getBoundingClientRect()
            return box.left < -0.5 || box.right > innerWidth + 0.5
          })
          .map((el) => el.tagName + ' ' + el.textContent.slice(0, 30)),
      )
      assert.deepEqual(clipped, [])
    }
    await page.goto(pathToFileURL('dist/index.html').href)
    await page.evaluate(() => document.fonts.ready)
    await layout()
    await pick('#info')
    await act('close')
    await pick('.hero-copy [data-go=hunt]')
    await page.waitForSelector('#reading strong')
    await act('finish')
    assert.match(await page.innerText('#reading'), /99%/)
    await layout()
    await pick('#forward button')
    await act('next')
    await act('inspect')
    await act('close')
    await layout()
    await pick('.copy [data-go=play]')
    await layout()
    let series = 1
    const mode = width === 390 ? 'miss' : width === 320 ? 'tie' : 'win'
    await act('begin')
    for (const [i, g] of leagues[series].generations.entries()) {
      const correct = g.board.indexOf(0)
      const pos = mode === 'win' ? correct : mode === 'tie' ? g.arena.index : (correct + 1) % 9
      await pick('.tile[data-index="' + pos + '"]')
      assert.equal(await page.locator('.tile.correct').getAttribute('data-index'), String(correct))
      assert.equal(await page.locator('.tile:disabled').count(), 9)
      await layout()
      await act('continue')
    }
    assert.equal(
      await page.innerText('h2'),
      mode === 'win' ? 'You beat Jev!' : mode === 'miss' ? 'Jev wins.' : 'It’s a draw.',
    )
    await layout()
    await act('again')
    await act('switch')
    assert.match(await page.innerText('.readings'), /04/)
    await page.close()
    console.log(width + 'px', mode, 'OK')
  }
  const motion = await browser.newPage({ viewport: { width: 1280, height: 760 } })
  motion.on('pageerror', (err) => issues.push(err.message))
  await motion.goto(pathToFileURL('dist/index.html').href)
  const [archive] = await Promise.all([motion.waitForEvent('download'), motion.click('#source')])
  assert.equal(archive.suggestedFilename(), 'Jevolution-source.zip')
  assert.ok(readFileSync(await archive.path()).equals(readFileSync('dist/Jevolution-source.zip')))
  await motion.click('.hero-copy [data-go=hunt]')
  await motion.waitForSelector('#reading strong')
  await motion.click('[data-do=toggle]')
  const paused = await motion.inputValue('input')
  await motion.waitForTimeout(300)
  assert.equal(await motion.inputValue('input'), paused)
  await motion.click('[data-do=toggle]')
  await motion.waitForSelector('#forward [data-go=evolve]')
  await motion.waitForSelector('[aria-label=Replay]')
  await motion.click('#forward [data-go=evolve]')
  await motion.waitForSelector('[aria-label="Replay evolution"]')
  assert.equal(await motion.innerText('.steps [aria-current]'), '05')
  await motion.goto(pathToFileURL('dist/index.html').href + '#play-04')
  await motion.waitForSelector('[data-do=begin]')
  assert.match(await motion.innerText('.readings'), /04/)
  await motion.close()
  console.log('Animation, pause, source download and series links OK')
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
