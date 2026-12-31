import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage()
const errors = new Set()
page.on('console', (m) => {
  if (m.type() === 'error') errors.add(m.text().slice(0, 400))
})
page.on('pageerror', (e) => errors.add(e.message))
try {
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.using-stage canvas')
  await page.waitForTimeout(1200)
  for (const [width, height] of [
    [390, 844],
    [1280, 720],
    [1440, 900],
    [375, 667],
    [768, 1024],
    [1024, 768],
    [320, 568],
    [1920, 1080],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(220)
    const positions = await page.evaluate(() => {
      const pos = (key) => document.querySelector(key).getBoundingClientRect().top + scrollY
      const h = document.querySelector('header').offsetHeight
      const work = pos('#work') - h
      const pin = document.querySelector('.work-travel').offsetHeight
      return {
        work,
        pin,
        about: pos('#about'),
        contact: pos('#contact'),
        end: document.documentElement.scrollHeight - innerHeight,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }
    })
    console.log(width, JSON.stringify(positions))
    assert.equal(positions.overflow, 0)
    if (![390, 1280, 1440, 375, 768].includes(width)) continue
    const { work, pin, about, contact } = positions
    const shots = { work, about, contact }
    if (width === 390 || width === 1440)
      Object.assign(shots, {
        data: work + pin * 0.51,
        application: work + pin * 0.88,
        handOff: work - height * 0.49,
        dark: about - height * 0.49,
        light: contact - height * 0.49,
      })
    for (const [name, y] of Object.entries(shots)) {
      await page.evaluate((y) => scrollTo(0, y), y)
      await page.waitForTimeout(750)
      await page.screenshot({ path: 'test-results/' + width + '-' + name + '.png', timeout: 8000 })
    }
  }
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  phone.on('pageerror', (e) => errors.add(e.message))
  phone.on('console', (m) => {
    if (m.type() === 'error') errors.add(m.text().slice(0, 400))
  })
  for (const key of ['about', 'contact', 'work']) {
    await phone.goto('about:blank')
    await phone.goto('http://127.0.0.1:5173/#' + key)
    await phone.waitForSelector('.using-stage canvas', { timeout: 9500 })
    await phone.waitForTimeout(900)
    const gap = await phone.evaluate(
      (key) =>
        document.getElementById(key).getBoundingClientRect().top -
        (key === 'work' ? document.querySelector('header').offsetHeight : 0),
      key,
    )
    console.log('Direct phone link', key, 'offset', Math.round(gap))
    await phone.screenshot({ path: 'test-results/direct-' + key + '.png' })
    if (Math.abs(gap) > 2) errors.add(key + ' offset ' + gap)
    await phone.locator('#' + key + ' .orbit').tap()
    const state = {
      about: '.about-skills button:nth-child(2)[aria-pressed=true]',
      contact: '.print-action:disabled',
      work: '.work-action[aria-pressed=true]',
    }
    await phone.waitForSelector(state[key], { timeout: 4000 })
  }
  assert.deepEqual([...errors], [])
} finally {
  if (errors.size) console.log(Array.from(errors).slice(0, 3))
  await browser.close()
}
