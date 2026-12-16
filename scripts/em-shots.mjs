// صور أزرار الطوارئ: الرئيسية + شيت الطوارئ من مسار البلاغ
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()

await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })
await page.waitForTimeout(900)
await page.evaluate(() => {
  const h = Array.from(document.querySelectorAll('.section__head h2')).find((x) => (x.textContent || '').includes('الطوارئ'))
  h?.scrollIntoView({ block: 'start' })
})
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/52-emergency-home.png` })

// من مسار البلاغ
await page.goto(BASE + '/report', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(800)
await page.getByRole('button', { name: 'أرقام الطوارئ' }).click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/53-emergency-report.png` })
console.log('✓ emergency shots')
await browser.close()
