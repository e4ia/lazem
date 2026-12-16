import { chromium } from 'playwright'
const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []
const phone = { width: 390, height: 844 }

async function open(viewport, { lang = 'ar', theme = 'light', scale = 2, notifications = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, locale: lang === 'ar' ? 'ar-EG' : 'en-GB' })
  if (notifications) await ctx.grantPermissions(['notifications'], { origin: BASE })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(500)
  await page.evaluate(([l, t]) => { localStorage.setItem('lazem.ui.lang', l); localStorage.setItem('lazem.theme', t) }, [lang, theme])
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(700)
  await page.locator('.auth__demo-btns button').first().click()
  await page.waitForTimeout(1400)
  return { page, ctx }
}

// 103 الإشعارات: الألوان + البانر + المفتاح
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/103-notif-priority.png` })
  await ctx.close()
}

// 104 إذن الإشعارات ممنوح + اختبار الـ service worker
{
  const { page, ctx } = await open(phone, { notifications: true })
  await page.goto(BASE + '/notifications', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1200)
  const probe = await page.evaluate(async () => {
    const perm = 'Notification' in window ? Notification.permission : 'unsupported'
    const reg = await navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null)
    let shown = false
    try {
      await reg.showNotification('لازم — تجربة', { body: 'إشعار من شريط الموبايل', icon: '/icons/notif-192.png', tag: 't1' })
      shown = true
    } catch (e) { shown = String(e) }
    return { perm, hasReg: !!reg, shown }
  })
  console.log('SW probe:', JSON.stringify(probe))
  await page.screenshot({ path: `${OUT}/104-notif-granted.png` })
  await page.goto(BASE + '/settings', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.getByText('إشعارات الموبايل').scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/105-settings-device.png` })
  await ctx.close()
}

// 106 كليك يمين
{
  const { page, ctx } = await open(phone)
  await page.goto(BASE + '/home', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)
  await page.mouse.click(200, 420, { button: 'right' })
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/106-context-menu.png` })
  await ctx.close()
}

// 107 اللوجو في الوضع الليلي + Ctrl+/
{
  const { page, ctx } = await open(phone, { theme: 'dark' })
  await page.goto(BASE + '/menu', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `${OUT}/107-dark-logo.png` })
  await page.keyboard.press('Control+/')
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/108-shortcuts-ctrl.png` })
  await ctx.close()
}

await browser.close()
console.log(errors.length ? 'ERRORS: ' + errors.slice(0, 8).join(' | ') : 'NO ERRORS')
