// صور الباتش الجديد: الإشعارات، البحث، الوضع الليلي، الديسكتوب والتابلت، الإنجليزي والفرنسي
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []

async function open(viewport, { lang = 'ar', theme = 'light', scale = 2 } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, locale: lang === 'ar' ? 'ar-EG' : lang === 'fr' ? 'fr-FR' : 'en-GB' })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(500)
  await page.evaluate(([l, t]) => {
    localStorage.setItem('lazem.ui.lang', l)
    localStorage.setItem('lazem.theme', t)
  }, [lang, theme])
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(700)
  // أول زرار في صف الدخول التجريبي = مواطن (الاسم بيتغير مع اللغة)
  await page.locator('.auth__demo-btns button').first().click()
  await page.waitForTimeout(1400)
  return { page, ctx }
}

const phone = { width: 390, height: 844 }

// 86 الإشعارات
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/86-notifications.png` })
  await ctx.close()
}

// 87 البحث
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/search?q=قمامة', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/87-search.png` })
  await ctx.close()
}

// 88 الوضع الليلي — الرئيسية
{
  const { page, ctx } = await open(phone, { theme: 'dark' })
  await page.goto(BASE + '/home', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/88-dark-home.png` })
  await page.goto(BASE + '/settings', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.getByText('وضع الشاشة').scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/89-dark-settings.png` })
  await ctx.close()
}

// 90 ديسكتوب — الرئيسية بالشريط الجانبي
{
  const { page, ctx } = await open({ width: 1280, height: 860 }, { scale: 1 })
  await page.goto(BASE + '/home', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/90-desktop-home.png` })
  // 91 نافذة الاختصارات
  await page.keyboard.press('?')
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/91-desktop-shortcuts.png` })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  await page.goto(BASE + '/wallet', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/92-desktop-wallet.png` })
  await ctx.close()
}

// 93 تابلت
{
  const { page, ctx } = await open({ width: 834, height: 1112 }, { scale: 1 })
  await page.goto(BASE + '/reports', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1100)
  await page.screenshot({ path: `${OUT}/93-tablet-reports.png` })
  await ctx.close()
}

// 94 إنجليزي + 95 فرنسي
{
  const { page, ctx } = await open(phone, { lang: 'en' })
  await page.goto(BASE + '/home', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/94-en-home.png` })
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/95-en-notifications.png` })
  await ctx.close()
}
{
  const { page, ctx } = await open(phone, { lang: 'fr' })
  await page.goto(BASE + '/wallet', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/96-fr-wallet.png` })
  await ctx.close()
}

await browser.close()
console.log(errors.length ? 'ERRORS:\n' + errors.slice(0, 12).join('\n') : 'NO ERRORS')
