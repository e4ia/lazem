// صور الملف الشخصي وعيلتي — بدخل بحساب المواطن التجريبي وأصوّر كل شاشة
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()

// دخول سريع بحساب المواطن
await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })

// 1) الملف الشخصي
await page.goto(BASE + '/profile', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/25-profile.png` })

// 2) حفظ حقيقي: نكتب نبذة ونضغط حفظ
const bio = page.locator('.bio-field')
// نص متغيّر كل تشغيل عشان زرار الحفظ يبقى مفعّل (النبذة بتتحفظ فعلاً في السيرفر)
await bio.fill('مهندس تصميم من الجيزة. بستخدم لازم أبلّغ عن مشاكل الشارع، وبتابع عيلتي من نفس التطبيق. ' + new Date().toLocaleTimeString('ar-EG'))
await page.getByRole('button', { name: 'حفظ التغييرات' }).click()
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/26-profile-saved.png` })
console.log('✓ profile + save')

// 3) عيلتي
await page.goto(BASE + '/family', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/27-family-map.png` })

// 4) شيت العضو
await page.locator('.row', { hasText: 'نادية سيد' }).first().click()
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/28-family-member.png` })
await page.locator('.sheet__head .icon-btn').click()
await page.waitForTimeout(400)

// 5) كشف الدرجات
const grades = page.locator('.report-card').first()
await grades.scrollIntoViewIfNeeded()
await page.waitForTimeout(500)
await page.evaluate(() => {
  const el = document.querySelector('.report-card')
  if (el) el.scrollIntoView({ block: 'center' })
})
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/29-grades.png` })
console.log('✓ family + sheet + grades')

// أخطاء الكونسول
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.waitForTimeout(200)
if (errors.length) console.log('أخطاء:', errors)
await browser.close()
