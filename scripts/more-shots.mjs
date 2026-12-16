import { chromium } from 'playwright'
const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []
async function open(viewport, { lang = 'ar', theme = 'light', scale = 2 } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, locale: lang === 'ar' ? 'ar-EG' : 'en-GB' })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(500)
  await page.evaluate(([l, t]) => { localStorage.setItem('lazem.ui.lang', l); localStorage.setItem('lazem.theme', t) }, [lang, theme])
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(700)
  await page.locator('.auth__demo-btns button').first().click()
  await page.waitForTimeout(1300)
  return { page, ctx }
}
const phone = { width: 390, height: 844 }

// 97 الإشعارات بعد التنسيق الجديد
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/97-notifications-new.png` })
  await ctx.close()
}
// 98 مواقع الوزارات
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/ministries', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/98-ministries.png` })
  await ctx.close()
}
// 99 الرئيسية بعد تحسين الطباعة
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/home', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/99-home-typography.png` })
  await ctx.close()
}
// 100 ديسكتوب: مواقع الوزارات + الشريط الجانبي
{
  const { page, ctx } = await open({ width: 1280, height: 860 }, { scale: 1 })
  await page.goto(BASE + '/ministries', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/100-desktop-ministries.png` })
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/101-desktop-notifications.png` })
  await ctx.close()
}
// 102 إشعارات في الوضع الليلي
{
  const { page, ctx } = await open(phone, { theme: 'dark' })
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/102-dark-notifications.png` })
  await ctx.close()
}
await browser.close()
console.log(errors.length ? 'ERRORS: ' + errors.slice(0, 8).join(' | ') : 'NO ERRORS')
