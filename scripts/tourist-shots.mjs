// صور وضع السائح: الاكتشاف، النسخة الفرنسية، صفحة المعلم، والإقامة والسفارة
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

await page.goto(BASE + '/tourist', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2400)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/40-tourist-discover.png` })

// النسخة الفرنسية
await page.getByRole('button', { name: 'Français', exact: true }).click()
await page.waitForTimeout(1200)
await page.screenshot({ path: `${OUT}/41-tourist-french.png` })

// صفحة معلم (بالفرنسي)
await page.locator('.lm-card').first().click()
await page.waitForTimeout(1800)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/42-landmark-french.png` })

// الإنجليزية للمقارنة
await page.getByRole('button', { name: 'English', exact: true }).click()
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/43-landmark-english.png` })

// الإقامة والسفارة
await page.goto(BASE + '/tourist', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2200)
await page.evaluate(() => {
  const el = Array.from(document.querySelectorAll('.section h2')).find((h) => (h.textContent || '').includes('Best stays') || (h.textContent || '').includes('Meilleur') || (h.textContent || '').includes('أفضل إقامة'))
  el?.scrollIntoView({ block: 'start' })
})
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/44-tourist-stays.png` })
console.log('✓ tourist shots')
await browser.close()
