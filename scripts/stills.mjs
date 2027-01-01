// Regenerate the non-WebGL version with genuine frames from the same scene.
// Start the dev server first. This script only reads the loopback preview.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const output = new URL('../public/stills/', import.meta.url)
await mkdir(output, { recursive: true })
try {
  for (const [name, width, height] of [
    ['desktop', 1680, 1000],
    ['mobile', 405, 860],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: name === 'desktop' ? 1 : 2,
    })
    await page.addInitScript(() => {
      // The default drawing buffer is transient. Keep it just for this export.
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return get.call(
          this,
          type,
          type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
        )
      }
    })
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForSelector('.using-stage canvas')
    await page.getByRole('button', { name: 'Replay intro' }).waitFor()
    for (const key of ['intro', 'scan', 'stock', 'trace', 'report']) {
      if (key === 'intro') {
        await page.setViewportSize({ width: name === 'desktop' ? 2400 : 780, height })
        await page.waitForTimeout(350)
      }
      if (key !== 'intro') {
        await page.evaluate((key) => (location.hash = key), key)
        await page.waitForSelector('[data-frame=' + key + ']')
        await page.waitForTimeout(780)
      }
      const data = await page
        .locator('canvas')
        .evaluate((canvas) => canvas.toDataURL('image/webp', 0.91))
      const buf = Buffer.from(data.split(',')[1], 'base64')
      if (buf.length < 6000) throw Error('Empty frame: ' + key)
      const file = name + '-' + key + '.webp'
      await writeFile(new URL(file, output), buf)
      console.log(file, Math.round(buf.length / 1024) + ' KiB')
      if (key === 'intro') await page.setViewportSize({ width, height })
    }
    await page.close()
  }
} finally {
  await browser.close()
}
