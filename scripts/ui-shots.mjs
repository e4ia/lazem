// لقطات الشاشات الجديدة على مقاس موبايل 390×844، مع تشغيل الـ API والنسخة المبنية.
// الاستخدام: node scripts/ui-shots.mjs
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'

const OUT = process.env.SHOT_DIR || '/downloads/lazem-shots'
const API_PORT = Number(process.env.API_PORT || 8787)
const WEB_PORT = Number(process.env.WEB_PORT || 4191)
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'lazem-ui-'))
const kids = []

function run(cmd, args, env) {
  const child = spawn(cmd, args, { env: { ...process.env, ...env }, stdio: 'inherit' })
  kids.push(child)
  return child
}

async function waitFor(url) {
  for (let i = 0; i < 150; i++) {
    try { const r = await fetch(url); if (r.ok || r.status === 404) return } catch { /* لسه */ }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('timeout waiting for ' + url)
}

try {
  await fs.mkdir(OUT, { recursive: true })
  run(process.execPath, ['server/index.js'], { DEMO_LOGIN: '1', NODE_ENV: 'test', PORT: String(API_PORT), LAZEM_DATA_DIR: dir })
  await waitFor(`http://127.0.0.1:${API_PORT}/api/auth/options`)
  run('node_modules/.bin/vite', ['preview', '--port', String(WEB_PORT), '--strictPort'], {})
  await waitFor(`http://127.0.0.1:${WEB_PORT}/`)

  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
  page.on('console', (m) => console.log('console:', m.type(), m.text().slice(0, 200)))
  page.on('requestfailed', (r) => console.log('reqfail:', r.url(), r.failure()?.errorText))
  const shot = async (name) => {
    await page.waitForTimeout(600)
    await page.screenshot({ path: path.join(OUT, `${name}.png`) })
    console.log('shot:', name)
  }

  // 1) الدخول بحساب تجريبي من الشاشة نفسها (الرقم القومي + 123456)
  await page.goto(`http://127.0.0.1:${WEB_PORT}/login`, { waitUntil: 'networkidle' })
  await page.fill('input[autocomplete="username"]', '30008190102345')
  await page.fill('input[type="password"]', '123456')
  await page.click('button[type="submit"]')
  try {
    await page.waitForURL('**/home', { timeout: 15000 })
  } catch (err) {
    console.log('login failed, url:', page.url())
    console.log('form errors:', await page.locator('.form-error, .field__error').allTextContents().catch(() => []))
    console.log('body:', (await page.locator('body').innerText().catch(() => '')).slice(0, 400))
    throw err
  }
  await shot('01-home-after-login')

  // 2) القائمة: مفيش «قريبًا» على البندين
  await page.goto(`http://127.0.0.1:${WEB_PORT}/menu`, { waitUntil: 'networkidle' })
  await shot('02-menu-no-soon')
  const soonChips = await page.locator('.chip--soon').count()
  console.log('soon chips in menu:', soonChips)

  // 3) كود الطالب / المعلم
  await page.getByText('كود الطالب / المعلم', { exact: true }).first().click()
  await page.waitForURL('**/school-code')
  await page.fill('input[placeholder="ST-GZ-2207"]', 'ST-GZ-2207')
  await page.click('button[type="submit"]')
  await page.waitForSelector('.kv', { timeout: 10000 })
  await shot('03-school-code-student')
  await page.fill('input[placeholder="ST-GZ-2207"]', 'T-GZ-1409')
  await page.click('button[type="submit"]')
  await page.waitForSelector('.kv', { timeout: 10000 })
  await shot('04-school-code-teacher')

  // 4) حساب موظف حكومي: تقديم طلب
  await page.goto(`http://127.0.0.1:${WEB_PORT}/staff-account`, { waitUntil: 'networkidle' })
  await shot('05-staff-account-form')
  await page.selectOption('select', 'education')
  await page.fill('input[placeholder="EMP-1234"]', 'EMP-2041')
  await page.fill('textarea', 'أخصائي شؤون طلاب في إدارة الدقي')
  await page.click('button[type="submit"]')
  await page.waitForSelector('.chip--processing', { timeout: 10000 })
  await shot('06-staff-account-pending')

  // 5) المطوّر بيشوف الطلب في قايمة المراجعة
  await page.evaluate(() => localStorage.removeItem('lazem.token'))
  await page.goto(`http://127.0.0.1:${WEB_PORT}/login`, { waitUntil: 'networkidle' })
  await page.fill('input[autocomplete="username"]', '29605151234569')
  await page.fill('input[type="password"]', '123456')
  await page.click('button[type="submit"]')
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 })
  await page.goto(`http://127.0.0.1:${WEB_PORT}/staff-account`, { waitUntil: 'networkidle' })
  await shot('07-staff-account-review')

  await browser.close()
  console.log('OK ->', OUT)
} finally {
  for (const k of kids) { try { k.kill() } catch { /* متقفل */ } }
}
