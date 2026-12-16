// صور الإعدادات والأجهزة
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

await page.goto(BASE + '/settings', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/36-settings.png` })

// نتأكد إن التوجل بيحفظ فعلًا ويطبّق محليًا
const before = await page.evaluate(() => localStorage.getItem('lazem.animations'))
await page.locator('.toggle').first().click()
await page.waitForTimeout(900)
const after = await page.evaluate(() => localStorage.getItem('lazem.animations'))
console.log('animation flag:', before, '->', after)

// نرجّعه زي ما كان
await page.locator('.toggle').first().click()
await page.waitForTimeout(700)

// النص التاني من الشاشة
await page.evaluate(() => window.scrollTo(0, 620))
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/37-settings-lower.png` })

// الأجهزة
await page.goto(BASE + '/settings/devices', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/38-devices.png` })

// تأكيد تسجيل الخروج
await page.getByRole('button', { name: 'تسجيل خروج' }).first().click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/39-device-confirm.png` })
console.log('✓ settings + devices')
await browser.close()
