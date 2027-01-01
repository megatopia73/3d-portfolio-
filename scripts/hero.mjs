// Inspect the actual camera path at repeatable points on the development server.
// Pass --export to refresh the lightweight posters used while WebGL starts.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const output = new URL('../public/stills/', import.meta.url)
const posters = new Map()
const exporting = process.argv.includes('--export')
const issues = []
await mkdir('test-results', { recursive: true })
try {
  for (const [name, width, height] of [
    ['desktop', 1680, 1000],
    ['mobile', 405, 860],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: name === 'desktop' ? 1 : 2,
    })
    page.setDefaultTimeout(13000)
    if (exporting)
      await page.route('**/stills/*-opening.webp', (route) => route.fulfill({ status: 204 }))
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text().slice(0, 400))
    })
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return get.call(
          this,
          type,
          type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
        )
      }
      // Pause the Three.js clock without blocking the browser's paint loop.
      const now = performance.now.bind(performance)
      const raf = requestAnimationFrame.bind(window)
      let stop = 0,
        limit = Infinity
      performance.now = () => Math.min(limit, now())
      window.captureAt = (value) => {
        stop = value
        window.paused = false
        limit = Infinity
      }
      window.requestAnimationFrame = (fn) =>
        raf((t) => {
          fn(t)
          if (stop <= 1 && !window.paused && document.querySelector('.using-stage')) {
            const value = parseFloat(
              document.querySelector('.intro')?.style.getPropertyValue('--played'),
            )
            if (value >= stop) {
              limit = now()
              window.paused = true
            }
          }
        })
    })
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForSelector('.using-stage canvas')
    const snap = (key) =>
      page.screenshot({ path: 'test-results/' + name + '-' + key + '.png', scale: 'css' })
    for (const position of [0, 0.2, 0.38, 0.52, 0.63, 0.78, 1]) {
      if (position) await page.evaluate((p) => window.captureAt(p), position)
      await page.waitForFunction(() => window.paused)
      await page.waitForTimeout(position ? 65 : 800)
      const played = await page
        .locator('.intro')
        .evaluate((el) => Number(el.style.getPropertyValue('--played')))
      assert.ok(Math.abs(played - position) < 0.04, 'Unexpected camera position ' + played)
      await snap('hero' + Math.round(position * 100))
      if (name === 'desktop' && (position === 0.38 || position === 0.52)) {
        for (const [w, h] of [
          [1024, 768],
          [900, 900],
        ]) {
          await page.setViewportSize({ width: w, height: h })
          await page.waitForTimeout(200)
          await snap('hero' + Math.round(position * 100) + '-' + w)
        }
        await page.setViewportSize({ width, height })
        await page.waitForTimeout(200)
      }
      if (exporting && (position === 0 || position === 1)) {
        // Export overscan at both edges so wider viewports don't crop the rollers.
        await page.setViewportSize({ width: name === 'desktop' ? 2400 : 780, height })
        await page.waitForTimeout(350)
        const data = await page.locator('canvas').evaluate((c) => c.toDataURL('image/webp', 0.94))
        const buf = Buffer.from(data.split(',')[1], 'base64')
        assert.ok(buf.length > 6000)
        posters.set(name + '-' + (position ? 'intro' : 'opening') + '.webp', buf)
        await page.setViewportSize({ width, height })
        await page.waitForTimeout(200)
      }
    }
    await page.evaluate(() => window.captureAt(2))
    if (name === 'desktop') {
      for (const [corner, x, y] of [
        ['tl', 1, 1],
        ['tr', width - 2, 1],
        ['br', width - 2, height - 2],
        ['bl', 1, height - 2],
      ]) {
        await page.mouse.move(x, y)
        await page.waitForTimeout(550)
        await snap(corner)
      }
      for (const [w, h] of [
        [1280, 720],
        [1024, 768],
        [900, 900],
        [844, 390],
        [768, 1024],
        [320, 568],
        [375, 667],
        [430, 820],
      ]) {
        await page.setViewportSize({ width: w, height: h })
        await page.mouse.move(w / 2, h / 2)
        await page.waitForTimeout(475)
        await snap('size' + w)
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
        )
      }
    }
    await page.close()
    console.log(name, 'opening captured')
  }
  assert.deepEqual(issues, [])
  for (const [file, buf] of posters) {
    await writeFile(new URL(file, output), buf)
    console.log(file, Math.round(buf.length / 1024) + ' KiB')
  }
} finally {
  await browser.close()
}
