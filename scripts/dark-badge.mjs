import { chromium } from 'playwright'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'ar-EG' })
const p = await ctx.newPage()
const errors = []
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
await p.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(500)
await p.evaluate(() => localStorage.setItem('lazem.theme', 'dark'))
await p.reload({ waitUntil: 'domcontentloaded' })
await p.waitForTimeout(700)
await p.locator('.auth__demo-btns button').first().click()
await p.waitForTimeout(1500)
await p.goto('http://localhost:5173/home', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(1200)
// اللقطة الكاملة للهيدر
await p.screenshot({ path: '/downloads/lazem/screenshots/116-dark-header-fixed.png', clip: { x: 0, y: 0, width: 390, height: 190 } })
// وتكبير على الشارة نفسها
const box = await p.locator('.logo-badge').first().boundingBox()
if (box) await p.screenshot({ path: '/downloads/lazem/screenshots/117-dark-badge-zoom.png', clip: { x: Math.max(0, box.x - 12), y: Math.max(0, box.y - 12), width: box.width + 24, height: box.height + 24 } })
// ولقطة كاملة للصفحة
await p.screenshot({ path: '/downloads/lazem/screenshots/118-dark-home-full.png' })
await b.close()
console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'NO ERRORS')
