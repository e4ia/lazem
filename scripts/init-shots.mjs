// صور مبادرة النظافة: القايمة وجدول النقاط، ونموذج التسجيل، ومراجعة الموظف
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })

// 1) مواطن: الصفحة + النموذج
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()
await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })

await page.goto(BASE + '/initiatives', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/57-initiatives.png` })

await page.getByRole('button', { name: /سجّل مبادرة/ }).click()
await page.waitForTimeout(500)
await page.locator('.sheet input').first().fill('تنظيف مدخل شارع مصدق')
await page.locator('.sheet input').nth(1).fill('شارع مصدق — الدقي')
await page.locator('.sheet textarea').fill('شلنا المخلفات من مدخل الشارع، ودهنّا الجزء اللي كان مكتوب بإعلانات. الشغل اتعمل بمساهمة ٦ من سكان العمارات.')
await page.waitForTimeout(300)
await page.screenshot({ path: `${OUT}/58-initiative-form.png` })
await ctx.close()

// 2) موظف: طابور المراجعة
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const staff = await ctx2.newPage()
await staff.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await staff.waitForTimeout(600)
await staff.getByRole('button', { name: 'موظف', exact: true }).click()
await staff.waitForURL('**/staff', { timeout: 10000 })
await staff.goto(BASE + '/initiatives', { waitUntil: 'domcontentloaded' })
await staff.waitForTimeout(1300)
await staff.evaluate(() => {
  const h = Array.from(document.querySelectorAll('.section__head h2')).find((x) => (x.textContent || '').includes('مستنية مراجعة'))
  h?.scrollIntoView({ block: 'start' })
})
await staff.waitForTimeout(400)
await staff.screenshot({ path: `${OUT}/59-initiative-review.png` })
console.log('✓ initiatives')
await browser.close()
