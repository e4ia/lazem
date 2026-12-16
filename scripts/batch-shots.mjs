// صور الدفعة الجديدة: لوحة المطوّر، أمان الحساب، الدعم، مكتب الدعم، لجنة المراقبة، والتحديثات
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const API = 'http://localhost:8787/api'
const OUT = '/downloads/lazem/screenshots'

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []

async function session(label, path, shot, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(shot + ': ' + m.text()) })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: label, exact: true }).click()
  await page.waitForTimeout(1200)
  if (path) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1400)
  }
  if (opts.action) await opts.action(page)
  const scrollY = opts.scroll ?? 0
  await page.evaluate((y) => window.scrollTo(0, y), scrollY)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/${shot}.png` })
  if (opts.keepOpen) return { page, ctx }
  await ctx.close()
}

// 1) شاشة الدخول بالأدوار الجديدة
await session('مواطن', null, '75-login-roles', {
  action: async (p) => {
    await p.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
    await p.waitForTimeout(900)
    await p.getByText('دخول تجريبي سريع').scrollIntoViewIfNeeded()
    await p.waitForTimeout(300)
  },
})

// 2) لوحة المطوّر
await session('مطوّر', '/dashboard/dev', '76-dev-top')
await session('مطوّر', '/dashboard/dev', '77-dev-points', { scroll: 1500 })

// 3) أمان الحساب
await session('مواطن', '/account/security', '78-security-top')
await session('مواطن', '/account/security', '79-security-2fa', {
  scroll: 520,
  action: async (p) => {
    await p.getByRole('button', { name: /ابدأ الإعداد/ }).click()
    await p.waitForTimeout(1200)
  },
})

// 4) المواطن يفتح تذكرة منسّقة
const citizen = await session('مواطن', '/support', '80-support-compose', {
  action: async (p) => {
    await p.locator('.field__box input').first().fill('استفسار عن تحويل النقاط')
    await p.locator('.composer__input').fill(
      '# طلب توضيح\nعندي **1,240** نقطة وعايز أحولهم *كاش*.\n> الكود اللي على الشاشة اشتغل تمام.\n- هل التحويل بيوصل على طول؟\n-# شكرًا',
    )
    await p.waitForTimeout(500)
    await p.evaluate(() => window.scrollTo(0, 260))
  },
  keepOpen: true,
})

// نبعت التذكرة فعلًا من الشاشة
await citizen.page.getByRole('button', { name: /ابعت للتذكرة/ }).click()
await citizen.page.waitForTimeout(1500)

// الدعم يرد عليها من الـ API عشان التذكرة يبان فيها الطرفين
const supTok = await (await fetch(API + '/auth/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'support' }) })).json()
const list = await (await fetch(API + '/support', { headers: { Authorization: 'Bearer ' + supTok.token } })).json()
const latest = list.items.find((t) => t.subject.includes('تحويل النقاط')) ?? list.items[0]
await fetch(`${API}/support/${latest.id}/reply`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + supTok.token },
  body: JSON.stringify({
    text: '## أهلاً بك\nالتحويل بيوصل على محفظة الموبايل في نفس اليوم.\n> أقل مبلغ **300 نقطة** = 10 جنيه.\n- لو مش لاقي زرار التحويل، أكّد رقمك الأول\n||الملاحظة دي مخفية||',
  }),
})

await citizen.page.reload({ waitUntil: 'domcontentloaded' })
await citizen.page.waitForTimeout(1500)
await citizen.page.locator('.ticket__head').first().click()
await citizen.page.waitForTimeout(700)
await citizen.page.evaluate(() => window.scrollTo(0, 520))
await citizen.page.waitForTimeout(300)
await citizen.page.screenshot({ path: `${OUT}/81-support-thread.png` })
await citizen.ctx.close()

// 5) مكتب الدعم
await session('دعم', '/dashboard/support', '82-support-desk', {
  action: async (p) => {
    await p.waitForTimeout(800)
    await p.locator('.row').first().click()
    await p.waitForTimeout(800)
  },
})

// 6) لجنة المراقبة
await session('لجنة', '/dashboard/committee', '83-committee')

// 7) تحديثات الموقع
await session('مواطن', '/updates', '84-updates')

console.log('console errors:', errors.length ? errors : 'none')
await browser.close()
