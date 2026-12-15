import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const leagues = JSON.parse(readFileSync('data/league.json'))
const issues = []
assert.doesNotMatch(readFileSync('dist/index.html', 'utf8'), /AudioContext|Toggle sound|<audio\b/i)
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
    await act('scope')
    await pick('.ranks button:last-child')
    assert.match(await page.innerText('#rankInfo'), /Rank 10/)
    await act('close')
    await act('finish')
    assert.match(await page.innerText('#reading'), /100%/)
    await layout()
    await pick('#forward button')
    await act('next')
    await act('inspect')
    await act('close')
    await layout()
    await act('final')
    await page.waitForSelector('.falseMark')
    await act('compare')
    await act('close')
    await pick('.copy [data-go=play]')
    await layout()
    let series = 1
    const mode = width === 390 ? 'miss' : width === 320 ? 'slow' : 'win'
    await act('begin')
    for (const [i, g] of leagues[series].generations.entries()) {
      const correct = g.board.indexOf(0)
      const pos = mode === 'miss' ? (correct + 1) % 9 : correct
      await page.waitForSelector('.tile:enabled')
      if (mode === 'slow' || i === 4) {
        await page.waitForSelector('#model.' + (i === 4 ? 'miss' : 'found'))
        assert.equal(await page.locator('.tile:enabled').count(), 9)
        assert.equal(await page.locator('.tile b').count(), 0)
        assert.equal(await page.innerText('#verdict'), i === 4 ? 'Jev missed!' : 'Jev found it!')
      }
      await pick('.tile[data-index="' + pos + '"]')
      await page.waitForSelector('[data-do=continue]')
      assert.equal(
        await page.innerText('#model strong'),
        (g.arena.elapsedMs / 1000).toFixed(3) + ' s',
      )
      assert.equal(await page.locator('.tile.correct').getAttribute('data-index'), String(correct))
      assert.equal(await page.locator('.tile:disabled').count(), 9)
      await layout()
      await act('continue')
    }
    assert.equal(await page.innerText('h2'), mode === 'win' ? 'You beat Jev!' : 'Jev wins.')
    await layout()
    await act('again')
    await act('switch')
    assert.equal(await page.inputValue('#track'), '3')
    await page.close()
    console.log(width + 'px', mode, 'OK')
  }
  const motion = await browser.newPage({ viewport: { width: 1280, height: 760 } })
  motion.on('pageerror', (err) => issues.push(err.message))
  await motion.goto(pathToFileURL('dist/index.html').href)
  assert.equal(
    await motion.getAttribute('#source', 'href'),
    'https://github.com/atbender/jevolution',
  )
  assert.equal(await motion.getAttribute('#source', 'download'), null)
  assert.equal(await motion.getAttribute('#source', 'target'), '_blank')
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
  await motion.waitForSelector('#child svg')
  const initial = await motion.innerHTML('#child')
  await motion.waitForTimeout(1300)
  assert.notEqual(await motion.innerHTML('#child'), initial)
  await motion.waitForSelector('[aria-label="Replay evolution"]')
  assert.equal(await motion.innerText('.steps [aria-current]'), '05')
  await motion.goto(pathToFileURL('dist/index.html').href + '#play-12')
  await motion.waitForSelector('[data-do=begin]')
  assert.equal(await motion.inputValue('#track'), '11')
  await motion.close()
  console.log('Animation, pause, repository link and series links OK')
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
