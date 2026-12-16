import { chromium } from 'playwright'
const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []
async function open(viewport, { theme = 'light', scale = 2, notifications = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, locale: 'ar-EG' })
  if (notifications) await ctx.grantPermissions(['notifications'], { origin: BASE })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(500)
  await page.evaluate((t) => localStorage.setItem('lazem.theme', t), theme)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(700)
  await page.locator('.auth__demo-btns button').first().click()
  await page.waitForTimeout(1400)
  return { page, ctx }
}
const phone = { width: 390, height: 844 }

// 109 الخصوصية — أول الصفحة
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/privacy', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/109-privacy-top.png` })
  await page.evaluate(() => document.getElementById('collect')?.scrollIntoView())
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/110-privacy-table.png` })
  await page.goto(BASE + '/terms', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/111-terms.png` })
  await ctx.close()
}
// 112 ديسكتوب: الخصوصية بعرض القراية
{
  const { page, ctx } = await open({ width: 1280, height: 900 }, { scale: 1 })
  await page.goto(BASE + '/privacy', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/112-desktop-privacy.png` })
  await ctx.close()
}
// 113 اللوجو في الوضع الليلي — السبلاش
{
  const { page, ctx } = await open(phone, { theme: 'dark' })
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/113-dark-splash.png` })
  await page.goto(BASE + '/home', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/114-dark-home-logo.png` })
  await ctx.close()
}
// 115 الإشعارات مع إذن ممنوح (زرار تعلّم كمقروء في إشعار النظام)
{
  const { page, ctx } = await open(phone, { notifications: true })
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1100)
  const probe = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null)
    try {
      await reg.showNotification('بلاغك اتحل', {
        body: '«صندوق القمامة في شارع التحرير» اتحل. اتضافتلك 50 نقطة.',
        icon: '/icons/notif-192.png', badge: '/icons/badge-72.png',
        tag: 'lazem-test', image: '/ministries/local.png',
        actions: [{ action: 'mark-read', title: 'تعلّم كمقروء' }],
        data: { url: '/notifications', id: 'n1' },
      })
      return 'shown'
    } catch (e) { return String(e) }
  })
  console.log('device notification:', probe)
  await page.screenshot({ path: `${OUT}/115-notif-granted.png` })
  await ctx.close()
}
await browser.close()
console.log(errors.length ? 'ERRORS: ' + errors.slice(0, 6).join(' | ') : 'NO ERRORS')
