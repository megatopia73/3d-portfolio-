import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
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
async function pacing(page, gallery = false) {
  return page.evaluate(async (gallery) => {
    const stamps = []
    const end = document.querySelector('.reel').offsetHeight - innerHeight
    const lower = gallery ? end : 0
    const upper = gallery ? document.documentElement.scrollHeight - innerHeight : end
    const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
    const start = await tick()
    let now = start
    while (now - start < 6000) {
      scrollTo(0, lower + (upper - lower) * ((now - start) / 6000))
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
  }, gallery)
}
async function rotate(page, room) {
  const button = page.locator('#' + room + ' .orbit')
  const reset = page.locator('#' + room + ' .reset-angle')
  await button.press('ArrowLeft')
  await reset.waitFor()
  await button.press('Home')
  await reset.waitFor({ state: 'hidden' })
  const box = await button.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + box.width * 0.24, y + box.height * 0.08, { steps: 8 })
  await page.mouse.up()
  await reset.click()
  await reset.waitFor({ state: 'hidden' })
}
async function testLinks(page, label) {
  const live = label !== 'still'
  const desktop = label === 'desktop'
  await page.locator('.skip').click()
  await page.waitForFunction(
    () =>
      Math.abs(
        document.querySelector('#work').getBoundingClientRect().top -
          document.querySelector('header').offsetHeight,
      ) < 2,
  )
  const buttons = page.locator(desktop ? '.choose-job' : '.job-tabs button')
  const action = page.locator('.work-action')
  assert.equal(await buttons.count(), 3)
  if (live) {
    await rotate(page, 'work')
    for (const id of [1, 2, 0]) {
      await page.evaluate((index) => {
        const work = document.querySelector('#work')
        const pin = document.querySelector('.work-travel').offsetHeight
        const y =
          scrollY + work.getBoundingClientRect().top - document.querySelector('header').offsetHeight
        scrollTo(0, y + pin * index * 0.46)
      }, id)
      await page.waitForFunction(
        ({ id, desktop }) =>
          document
            .querySelectorAll(desktop ? '.choose-job' : '.job-tabs button')
            [id].getAttribute('aria-pressed') === 'true',
        { id, desktop },
      )
    }
  }
  for (const [index, button] of (await buttons.all()).entries()) {
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(await action.getAttribute('aria-pressed'), 'false')
    await action.click()
    assert.equal(await action.getAttribute('aria-pressed'), 'true')
    await page.waitForTimeout(live ? 920 : 150)
    await snap(page, label + '-work-' + index)
    await action.click()
  }
  if (desktop) {
    // Toggle while pinned at the third role and check continuity in both directions.
    await page.evaluate(() => scrollBy(0, document.querySelector('.work-travel').offsetHeight * 0.94))
    await page.waitForTimeout(200)
    for (const mode of ['stills', 'film']) {
      await page.locator('.motion').click()
      await page.waitForSelector('html[data-mode=' + mode + '][data-room=work]')
      if (mode === 'film') await page.waitForSelector('.using-stage canvas')
      await page.waitForTimeout(280)
      assert.equal(await buttons.last().getAttribute('aria-pressed'), 'true')
      assert.ok(
        await page.evaluate(
          () =>
            Math.abs(
              document.querySelector('.work-spread').getBoundingClientRect().top -
                document.querySelector('header').offsetHeight,
            ) < 2,
        ),
      )
    }
  }
  await page.locator('header [href="#about"]').click()
  await page.waitForFunction(
    () => Math.abs(document.querySelector('#about').getBoundingClientRect().top) < 2,
  )
  await page.waitForSelector('html.in-about')
  const layers = page.locator('.about-skills button')
  if (live) await rotate(page, 'about')
  await page.locator('.layer-action').click()
  assert.equal(await layers.nth(1).getAttribute('aria-pressed'), 'true')
  await layers.nth(2).click()
  assert.equal(await layers.nth(2).getAttribute('aria-pressed'), 'true')
  await page.waitForTimeout(700)
  await snap(page, label + '-layer')
  await page.locator('#about .orbit').press('Enter')
  assert.equal(await layers.first().getAttribute('aria-pressed'), 'true')
  await page.locator('header [href="#contact"]').click()
  await page.waitForFunction(
    () => Math.abs(document.querySelector('#contact').getBoundingClientRect().top) < 2,
  )
  if (live) await rotate(page, 'contact')
  assert.equal(await page.locator('.contact-address').getAttribute('href'), 'mailto:rs21946@gmail.com')
  await page.locator('.contact-copy').click()
  assert.equal(await page.evaluate(() => window.testCopy), 'rs21946@gmail.com')
  await page.getByText('Copied!').waitFor()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.save-card').click(),
  ])
  assert.equal(download.suggestedFilename(), 'Rohit-Sharma.vcf')
  const contents = await readFile(await download.path(), 'utf8')
  assert.ok(
    contents.includes('FN:Rohit Sharma') && contents.includes('EMAIL;TYPE=INTERNET:rs21946@gmail.com'),
  )
  assert.ok(!contents.includes('TEL'))
  const printer = page.locator('.print-action')
  if (live) {
    await page.waitForSelector('.print-action:disabled')
    await page.waitForTimeout(1050)
    await snap(page, label + '-feed')
    await page.waitForSelector('.print-action:enabled')
    await printer.click()
    await page.waitForSelector('.print-action:disabled')
    await page.waitForSelector('.print-action:enabled')
  } else {
    await printer.tap()
    assert.equal(
      await page.locator('#contact .model-poster').getAttribute('src'),
      '/stills/contact-feed.webp',
    )
    await printer.tap()
  }
  await snap(page, label + '-ticket')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.locator('.identity').click()
  await page.waitForFunction(() => scrollY === 0)
  await frame(page, 'intro')
}
try {
  const page = await open()
  await page.goto(url)
  await page.waitForSelector('.using-stage canvas')
  const skip = page.getByRole('button', { name: 'Skip intro' })
  const replay = page.getByRole('button', { name: 'Replay intro' })
  await skip.waitFor()
  await replay.waitFor()
  await page.evaluate(() => scrollTo(0, 40))
  await page.waitForTimeout(300)
  await replay.click()
  await skip.waitFor()
  await page.waitForFunction(
    () => parseFloat(document.querySelector('.intro').style.getPropertyValue('--played')) < 0.15,
  )
  assert.equal(await page.evaluate(() => scrollY), 0)
  await skip.click()
  await replay.waitFor()
  await page.mouse.move(860, 444)
  await page.waitForTimeout(500)
  await snap(page, 'intro')
  await replay.click()
  await skip.waitFor()
  await page.waitForTimeout(900)
  await page.locator('.start').click()
  await frame(page, 'scan')
  await seek(page, 0)
  await replay.waitFor()
  console.log('Opening, replay after partial scroll, skip and scroll takeover passed')
  console.log('Six-second desktop film scroll', await pacing(page))
  console.log('Six-second desktop gallery scroll', await pacing(page, true))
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
  await page.waitForSelector('.using-stage canvas')
  await frame(page, 'trace')
  await testLinks(page, 'desktop')
  console.log('Desktop scroll, drag, keyboard, motion, layers, replay, copy and vCard passed')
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
  await testLinks(page, 'mobile')
  console.log('Mobile viewport, job tabs and all interactions passed')
  await page.close()
  const reduced = await open({
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await reduced.goto(url)
  await reduced.waitForSelector('html[data-mode=stills]')
  assert.equal(await reduced.locator('.opening-control').count(), 0)
  assert.equal(await reduced.locator('canvas').count(), 0)
  for (const name of ['scan', 'stock', 'trace', 'report']) {
    await reduced.locator('.film-links [href="#' + name + '"]').tap()
    await frame(reduced, name)
    await reduced.waitForTimeout(200)
    await snap(reduced, 'still-' + name)
  }
  await testLinks(reduced, 'still')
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
