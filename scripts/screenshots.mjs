import { chromium } from 'playwright'
import fs from 'node:fs'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const PHOTO = '/tmp/report-photo.jpg'
fs.mkdirSync(OUT, { recursive: true })

const errors = []
const shot = async (page, name, wait = 350) => {
  await page.waitForTimeout(wait)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('✓', name)
}

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--font-render-hinting=none'],
})

const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: 'ar-EG',
  permissions: ['geolocation'],
  geolocation: { latitude: 30.0384, longitude: 211.2115 > 180 ? 31.2115 : 31.2115 },
})
const page = await ctx.newPage()
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

// 1. سبلاش
await page.goto(BASE, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2850)
await shot(page, '01-splash', 0)

// 2. تسجيل الدخول
await page.waitForURL('**/login', { timeout: 8000 })
await page.waitForTimeout(700)
await shot(page, '02-login')

// 3. حساب جديد (نموذج متملي)
await page.getByRole('tab', { name: 'حساب جديد' }).click()
await page.locator('input').nth(0).fill('30105151234567')
await page.waitForTimeout(200)
await page.locator('input').nth(1).fill('01099887766')
await page.locator('input').nth(2).fill('ahmed@example.com')
await page.locator('input').nth(3).fill('123456')
await page.locator('input').nth(4).fill('ahmed_dev')
await shot(page, '03-signup')

// 4. دخول تجريبي كمواطن
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })
await page.waitForTimeout(900)
await shot(page, '04-home')

// 5. بلاغ — اختيار القطاع
await page.getByRole('link', { name: /ابدأ بلاغ/ }).click()
await page.waitForURL('**/report')
await page.getByRole('button', { name: /التنمية المحلية/ }).click()
await shot(page, '05-report-sector')

// 5ب. بلاغ — التصنيف الفرعي ودرجة الخطر
await page.getByRole('button', { name: 'التالي' }).click()
await page.waitForTimeout(400)
await page.locator('.subcat', { hasText: 'إشغال طريق' }).first().click()
await page.locator('.sev', { hasText: 'متوسط' }).first().click()
await shot(page, '05b-report-subcats')

// 6. بلاغ — الصورة
await page.getByRole('button', { name: 'التالي' }).click()
await page.locator('input[type=file]').nth(1).setInputFiles(PHOTO)
await page.waitForTimeout(700)
await shot(page, '06-report-photo')

// 7. بلاغ — التفاصيل والموقع
await page.getByRole('button', { name: 'التالي' }).click()
await page.waitForTimeout(900)
await page.getByRole('button', { name: /إشغال طريق/ }).click()
await page.locator('textarea').fill('كشك فاكهة واقف على الرصيف من الصبح، المارة مش لاقيين يمشوا، والمكان بيتزحم بعد العصر.')
await shot(page, '07-report-details')

// 8. نجاح الإرسال
await page.getByRole('button', { name: /إرسال البلاغ/ }).click()
await page.getByText('بلاغك وصل للجهة المسؤولة').waitFor({ timeout: 10000 })
await shot(page, '08-report-success', 600)

// 9. بلاغاتي
await page.getByRole('button', { name: 'متابعة البلاغ' }).click()
await page.waitForURL('**/reports')
await page.waitForTimeout(600)
await page.locator('.report-card__head').first().click()
await shot(page, '09-reports')

// 10. المحفظة
await page.goto(BASE + '/wallet')
await page.waitForTimeout(900)
await shot(page, '10-wallet')

// 11. شيت الاستبدال
await page.locator('.redeem').first().click()
await shot(page, '11-wallet-redeem', 500)
await page.keyboard.press('Escape')
await page.locator('.sheet-backdrop').click({ position: { x: 10, y: 10 } })

// 12. القائمة
await page.goto(BASE + '/menu')
await page.waitForTimeout(800)
await shot(page, '12-menu')

// 13. قريبًا
await page.getByRole('button', { name: /خريطة مصر للسائح/ }).click()
await page.waitForTimeout(700)
await shot(page, '13-coming-soon')

// ---------- جانب الموظف ----------
const ctx2 = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: 'ar-EG',
})
const staff = await ctx2.newPage()
staff.on('pageerror', (e) => errors.push('staff pageerror: ' + e.message))
await staff.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await staff.waitForTimeout(900)
await staff.getByRole('button', { name: 'موظف', exact: true }).click()
await staff.waitForURL('**/staff', { timeout: 10000 })
await staff.waitForTimeout(1200)
await shot(staff, '14-staff-queue')

// تفاصيل أول بلاغ
await staff.locator('.report-card--queue').first().click()
await staff.waitForTimeout(600)
await shot(staff, '15-staff-detail')

// استلام البلاغ
await staff.getByRole('button', { name: /استلام البلاغ/ }).click()
await staff.waitForTimeout(1200)
await shot(staff, '16-staff-accepted')

// تأكيد الحل
await staff.getByRole('button', { name: 'جاري العمل', exact: true }).click()
await staff.waitForTimeout(600)
await staff.locator('.report-card--queue').first().click()
await staff.waitForTimeout(500)
await staff.getByRole('button', { name: /تأكيد الحل/ }).click()
await staff.waitForTimeout(900)
await staff.getByRole('button', { name: 'اتحلت', exact: true }).click()
await shot(staff, '17-staff-resolved', 500)

// ---------- المواطن بيشوف النقاط وصلت ----------
await page.goto(BASE + '/wallet')
await page.waitForTimeout(1100)
await shot(page, '18-wallet-after-resolve')

// ---------- نسخة الديسكتوب ----------
const ctx3 = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 2,
  locale: 'ar-EG',
})
const desk = await ctx3.newPage()
await desk.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await desk.waitForTimeout(800)
await desk.getByRole('button', { name: 'مواطن', exact: true }).click()
await desk.waitForURL('**/home', { timeout: 10000 })
await desk.waitForTimeout(900)
await desk.screenshot({ path: `${OUT}/19-desktop-home.png` })
console.log('✓ 19-desktop-home')

await browser.close()

console.log('\n--- أخطاء الكونسول ---')
console.log(errors.length ? errors.slice(0, 12).join('\n') : 'مفيش')
