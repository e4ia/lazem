// إعادة صور: شاشة الدخول بالأدوار، لوحة المطوّر (وضع الديمو)، ومكتب الدعم (قايمة + تذكرة)
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []

async function open(label, path) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(700)
  await page.getByRole('button', { name: label, exact: true }).click()
  await page.waitForTimeout(1300)
  if (path) { await page.goto(BASE + path, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1400) }
  return { page, ctx }
}

// شاشة الدخول: الأزرار بقت بتلف على أكتر من سطر
{
  const { page, ctx } = await open('مواطن', null)
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(800)
  await page.getByText('دخول تجريبي سريع').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${OUT}/75-login-roles.png` })
  await ctx.close()
}

// لوحة المطوّر
{
  const { page, ctx } = await open('مطوّر', '/dashboard/dev')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/76-dev-top.png` })
  await page.evaluate(() => window.scrollTo(0, 1400))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/77-dev-points.png` })
  await ctx.close()
}

// مكتب الدعم: القايمة، وبعدها تذكرة مفتوحة
{
  const { page, ctx } = await open('دعم', '/dashboard/support')
  await page.screenshot({ path: `${OUT}/82-support-desk.png` })
  await page.locator('.row').first().click()
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/82b-support-ticket.png` })
  await ctx.close()
}

console.log('errors:', errors.length ? errors : 'none')
await browser.close()
