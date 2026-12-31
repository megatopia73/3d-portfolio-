import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4173 } })
const url = server.resolvedUrls.local[0]
const issues = []
await mkdir('test-results', { recursive: true })

async function open(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options })
  page.setDefaultTimeout(9500)
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) issues.push(r.url() + ' ' + r.status())
  })
  // Capture the clipboard request in this page, preserving the system clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (v) => (window.testCopy = v) },
    })
  })
  return page
}
const snap = (page, name) => page.screenshot({ path: 'test-results/' + name + '.png', timeout: 12000 })
const frame = (page, name) => page.waitForSelector('[data-frame=' + name + ']')
async function seek(page, p) {
  await page.evaluate((value) => {
    const reel = document.querySelector('.reel')
    scrollTo(0, (reel.offsetHeight - reel.firstElementChild.offsetHeight) * value)
  }, p)
  await page.waitForTimeout(760)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
}
async function testLinks(page) {
  await page.locator('.skip').click()
  await page.waitForFunction(
    () =>
      Math.abs(
        document.querySelector('#work').getBoundingClientRect().top -
          document.querySelector('header').offsetHeight,
      ) < 2,
  )
  for (const button of await page.locator('.work-figure').all()) {
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
  }
  await page.locator('header [href="#about"]').click()
  await page.waitForFunction(
    () =>
      Math.abs(
        document.querySelector('#about').getBoundingClientRect().top -
          document.querySelector('header').offsetHeight,
      ) < 2,
  )
  await page.locator('header [href="#contact"]').click()
  await page.waitForFunction(
    () => document.querySelector('.contact-copy').getBoundingClientRect().bottom < innerHeight,
  )
  assert.equal(await page.locator('.contact-address').getAttribute('href'), 'mailto:rs21946@gmail.com')
  await page.locator('.contact-copy').click()
  assert.equal(await page.evaluate(() => window.testCopy), 'rs21946@gmail.com')
  await page.getByText('Copied!').waitFor()
  await page.locator('.identity').click()
  await page.waitForFunction(() => scrollY === 0)
  await frame(page, 'intro')
}
try {
  const page = await open()
  await page.goto(url)
  await page.waitForSelector('.rendered canvas')
  await page.waitForTimeout(1400)
  await page.mouse.move(860, 444)
  await snap(page, 'intro')
  const pacing = await page.evaluate(async () => {
    const stamps = []
    const max = document.querySelector('.reel').offsetHeight - innerHeight
    const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
    const start = await tick()
    let now = start
    while (now - start < 6000) {
      scrollTo(0, max * ((now - start) / 6000))
      const next = await tick()
      stamps.push(next - now)
      now = next
    }
    const sorted = stamps.sort((a, b) => a - b)
    return {
      callbacksPerSecond: Math.round((1000 * stamps.length) / (now - start)),
      p95ms: Math.round(sorted[Math.floor(0.95 * sorted.length)]),
      maxMs: Math.round(sorted.at(-1)),
      canvasWidth: document.querySelector('canvas').width,
    }
  })
  console.log('Six-second desktop scroll', pacing)
  await seek(page, 0)
  await page.locator('.start').focus()
  await page.keyboard.press('Enter')
  await frame(page, 'scan')
  assert.equal(new URL(page.url()).hash, '#scan')
  for (const [name, p] of Object.entries({
    scan: 0.114,
    extrusion: 0.196,
    stock: 0.36,
    trace: 0.644,
    grid: 0.797,
    report: 0.84,
    return: 1,
  })) {
    await seek(page, p)
    await snap(page, name)
  }
  await seek(page, 0.644)
  assert.equal(await page.locator('.scene-copy .done').count(), 3)
  await seek(page, 0.528)
  assert.equal(await page.locator('.scene-copy .done').count(), 1)
  await seek(page, 0.644)
  assert.equal(await page.locator('.scene-copy .done').count(), 3)
  console.log('Keyboard, reverse scrub and repeat sale passed')
  await page.locator('.motion').click()
  await page.waitForSelector('html[data-mode=stills]')
  await frame(page, 'trace')
  await page.waitForTimeout(700)
  await page.locator('.motion').click()
  await page.waitForSelector('.rendered canvas')
  await frame(page, 'trace')
  await testLinks(page)
  console.log('Motion toggle, work, about, copy and return passed')
  await page.setViewportSize({ width: 390, height: 844 })
  for (const [name, p] of Object.entries({
    intro: 0,
    scan: 0.114,
    extrusion: 0.196,
    stock: 0.36,
    trace: 0.644,
    grid: 0.797,
    report: 0.84,
    return: 1,
  })) {
    await seek(page, p)
    await snap(page, 'mobile-' + name)
  }
  await page.close()
  const reduced = await open({
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await reduced.goto(url)
  await reduced.waitForSelector('html[data-mode=stills]')
  assert.equal(await reduced.locator('canvas').count(), 0)
  for (const name of ['scan', 'stock', 'trace', 'report']) {
    await reduced.locator('.film-links [href="#' + name + '"]').tap()
    await frame(reduced, name)
    await reduced.waitForTimeout(200)
    await snap(reduced, 'still-' + name)
  }
  await testLinks(reduced)
  await reduced.close()
  console.log('Reduced motion and mobile tap navigation passed')
  const fallback = await open()
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === 'webgl2' ? null : get.call(this, type, ...rest)
    }
  })
  await fallback.goto(url + '#stock')
  await fallback.waitForSelector('html[data-mode=stills]')
  await frame(fallback, 'stock')
  await fallback.waitForTimeout(300)
  await snap(fallback, 'fallback')
  await fallback.close()
  console.log('WebGL fallback and #stock deep link passed')
  assert.deepEqual(issues, [])
  console.log('No console or resource errors')
} finally {
  if (issues.length) console.error(issues)
  await browser.close()
  await server.close()
}
