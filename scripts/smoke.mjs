// فحص سريع: بيفتح الشاشات الأساسية وبيسجل أي خطأ في الكونسول،
// وبيسيب صورة لكل مقاس عشان نراجعها بعنينا.
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/tmp/smoke'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []

const SCREENS = ['/home', '/report', '/reports', '/wallet', '/menu', '/settings', '/notifications', '/search?q=قمامة', '/updates', '/support', '/account/security', '/ration', '/bills', '/suggestions', '/initiatives', '/family', '/profile', '/verify', '/settings/devices', '/tourist']

async function run(name, viewport, shots) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'ar-EG' })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${name}] ${m.text()}`) })
  page.on('pageerror', (e) => errors.push(`[${name}] PAGEERROR ${e.message}`))
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'مواطن', exact: true }).click()
  await page.waitForTimeout(1200)
  for (const path of SCREENS) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(700)
    const text = await page.evaluate(() => document.body.innerText.slice(0, 120))
    if (!text.trim()) errors.push(`[${name}] EMPTY ${path}`)
  }
  for (const [path, file] of shots) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${OUT}/${file}` })
  }
  await ctx.close()
}

await run('mobile', { width: 390, height: 844 }, [['/home', 'm-home.png'], ['/notifications', 'm-notif.png'], ['/search?q=قمامة', 'm-search.png'], ['/report', 'm-report.png']])
await run('desktop', { width: 1280, height: 860 }, [['/home', 'd-home.png'], ['/search?q=قمامة', 'd-search.png'], ['/wallet', 'd-wallet.png']])

await browser.close()
console.log(errors.length ? errors.slice(0, 25).join('\n') : 'NO ERRORS')
