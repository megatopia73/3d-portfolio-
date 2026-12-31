// Capture high resolution, transparent versions of each interactive model, including
// both ends of each action. These are displayed without WebGL or with motion off.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const results = new URL('../test-results/', import.meta.url)
const stills = new URL('../public/stills/', import.meta.url)
await mkdir(results, { recursive: true })
const url = 'http://127.0.0.1:5173/'
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return get.call(
        this,
        type,
        type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
      )
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 600))
  })
  await page.goto(url)
  await page.waitForSelector('.world canvas', { timeout: 8500 })
  await page.waitForTimeout(1500)
  const go = async (key) => {
    await page.evaluate(
      (key) => document.querySelector('#' + key).scrollIntoView({ behavior: 'instant' }),
      key,
    )
    await page.waitForTimeout(1000)
  }
  const save = async (name, room, delay = 920) => {
    await page.waitForTimeout(delay)
    const data = await page.evaluate((room) => {
      const canvas = document.querySelector('.world canvas')
      const rect = document.querySelector('#' + room + ' .model-stage').getBoundingClientRect()
      const scale = canvas.width / innerWidth
      const output = document.createElement('canvas')
      // Include the soft shadows outside the interaction rectangle. Keep the
      // overscan in sync with .model-poster in editorial.css.
      const pad = 0.1
      output.width = Math.round(rect.width * scale * (1 + 2 * pad))
      output.height = Math.round(rect.height * scale * (1 + 2 * pad))
      const ctx = output.getContext('2d')
      ctx.drawImage(
        canvas,
        (rect.width * pad - rect.left) * scale,
        (rect.height * pad - rect.top) * scale,
      )
      ctx.globalCompositeOperation = 'destination-in'
      for (const [w, h] of [
        [output.width, 0],
        [0, output.height],
      ]) {
        const gradient = ctx.createLinearGradient(0, 0, w, h)
        gradient.addColorStop(0, 'transparent')
        gradient.addColorStop(0.075, 'black')
        gradient.addColorStop(0.925, 'black')
        gradient.addColorStop(1, 'transparent')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, output.width, output.height)
      }
      return output.toDataURL('image/webp', 0.935)
    }, room)
    const buf = Buffer.from(data.split(',')[1], 'base64')
    if (buf.length < 3500) throw Error(name + ' frame was empty')
    await writeFile(new URL(name + '.webp', stills), buf)
    console.log(name, buf.length)
    await page.screenshot({ path: new URL(name + '.png', results).pathname.replaceAll('%20', ' ') })
  }
  await go('work')
  for (const i of [0, 1, 2]) {
    if (i) await page.locator('.choose-job').nth(i).click()
    await save('work-' + i, 'work')
    await page.locator('.work-action').click()
    await save('work-' + i + '-open', 'work')
  }
  await go('about')
  for (const i of [0, 1, 2]) {
    await page.locator('.about-skills button').nth(i).click()
    await save('about-' + i, 'about')
  }
  await go('contact')
  await save('contact', 'contact')
  await page.locator('.print-action').click()
  await save('contact-feed', 'contact', 1080)
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
