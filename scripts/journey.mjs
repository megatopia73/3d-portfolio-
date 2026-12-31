import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  const errors = new Set()
  page.on('pageerror', (e) => errors.add(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.add(m.text().slice(0, 650))
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.using-stage canvas')
  await page.waitForTimeout(1000)
  for (const [width, height] of [
    [1120, 700],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(280)
    const moves = await page.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect()
      return ['#work', '#about', '#contact'].map((id, k) => {
        const a = box(['.reel', '#work', '#about'][k]).bottom + scrollY - innerHeight
        const b = box(id).top + scrollY - (k === 0 ? box('header').height : 0)
        return [a, b]
      })
    })
    console.log(width, JSON.stringify(moves))
    const crossing = async (k, progress) => {
      const [start, end] = moves[k]
      const y = start + ((end - start) * progress) / 100
      await page.evaluate((y) => scrollTo(0, y), y)
      await page.waitForTimeout(535)
      const state = await page.evaluate(() => ({
        flying: document.documentElement.classList.contains('flying'),
        overflow: document.documentElement.scrollWidth - innerWidth,
        y: scrollY,
      }))
      assert.equal(state.overflow, 0)
      assert.ok(Math.abs(state.y - y) < 2)
      if (progress >= 25 && progress <= 75) assert.equal(state.flying, true)
      if (progress === 0 || progress === 100) assert.equal(state.flying, false)
    }
    for (const k of [0, 1, 2]) {
      for (const t of [0, 16, 22, 27, 37, 45, 54, 63, 72, 82, 92, 100]) {
        await crossing(k, t)
        await page.screenshot({
          path: 'test-results/route-' + width + '-' + k + '-' + t + '.png',
          timeout: 9500,
        })
      }
      console.log(width, k, 'done', Array.from(errors))
    }
    for (const k of [2, 1, 0]) {
      await crossing(k, 45)
      await page.screenshot({ path: 'test-results/reverse-' + width + '-' + k + '.png' })
      await crossing(k, 0)
    }
    await crossing(1, 61)
    for (const mode of ['stills', 'film']) {
      await page.locator('.motion').click()
      await page.waitForSelector('html[data-mode=' + mode + '][data-room=about]')
      if (mode === 'film') await page.waitForSelector('.using-stage canvas')
      assert.ok(
        await page.evaluate(
          () => Math.abs(document.getElementById('about').getBoundingClientRect().top) < 2,
        ),
      )
    }
    console.log('Reverse scroll and mid-flight motion switch passed at', width)
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(420)
  }
  assert.deepEqual([...errors], [])
} finally {
  await browser.close()
}
