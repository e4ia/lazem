// صور: تأكيد رقم الموبايل بـOTP — الإعدادات، بانر المحفظة، الشاشة، الكود، النجاح
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })

const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })

await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })

// 1) صف تأكيد الرقم في الإعدادات
await page.goto(BASE + '/settings', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1400)
await page.getByText('تأكيد رقم الموبايل').first().scrollIntoViewIfNeeded()
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/63-settings-verify-row.png` })

// 2) بانر المحفظة
await page.goto(BASE + '/wallet', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/64-wallet-verify-banner.png` })

// 3) شاشة التأكيد قبل الإرسال
await page.goto(BASE + '/verify', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.screenshot({ path: `${OUT}/65-verify-start.png` })

// 4) بعد الإرسال: الكود ظاهر على الشاشة
await page.getByRole('button', { name: /ابعت الكود/ }).click()
await page.waitForTimeout(900)
const demoCode = (await page.locator('.otp-demo__code').innerText()).trim()
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/66-verify-demo-code.png` })

// 5) ندخل الكود ونأكد
await page.locator('.otp-input').fill(demoCode)
await page.waitForTimeout(200)
await page.screenshot({ path: `${OUT}/67-verify-typed.png` })
await page.getByRole('button', { name: /تأكيد الكود/ }).click()
await page.waitForTimeout(1400)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/68-verify-done.png` })

// 6) المحفظة بعد التأكيد (البانر اختفى)
await page.goto(BASE + '/wallet', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/69-wallet-after-verify.png` })

console.log('demo code used:', demoCode)
console.log('console errors:', errors.length ? errors : 'none')
await ctx.close()

// 7) كشف الفصل بأكواد الطلاب + صفحة الطالب بالمدرسة الجديدة
async function open(role, label, path, shot, scrollTo) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
  const p = await c.newPage()
  await p.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(600)
  await p.getByRole('button', { name: label, exact: true }).click()
  await p.waitForURL(`**/${role}`, { timeout: 10000 })
  await p.goto(BASE + path, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1400)
  if (scrollTo) {
    await p.evaluate((text) => {
      const el = Array.from(document.querySelectorAll('h2, .section__head h2')).find((h) => (h.textContent || '').includes(text))
      el?.scrollIntoView({ block: 'start' })
    }, scrollTo)
    await p.waitForTimeout(500)
  } else {
    await p.evaluate(() => window.scrollTo(0, 0))
  }
  await p.screenshot({ path: `${OUT}/${shot}.png` })
  await c.close()
}

await open('dashboard/teacher', 'مدرس', '/dashboard/teacher', '70-teacher-roster-codes', 'فصولي')
await open('dashboard/student', 'طالب', '/dashboard/student', '71-student-school', 'المستوى')
console.log('✓ otp + codes')
await browser.close()
