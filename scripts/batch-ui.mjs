import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'

const out = process.env.SHOT_DIR || path.resolve('batch-ui-shots')
const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lazem-ui-'))
await fs.mkdir(out, { recursive: true })
const origin = 'http://127.0.0.1:4173'
const apiUrl = 'http://127.0.0.1:8787'
const children = []
let browser
const run = (program, args, env) => {
  const child = spawn(program, args, { env: { ...process.env, ...env }, stdio: 'inherit' })
  children.push(child)
  return child
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function waitReady(endpoint, child) {
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error(`Server stopped before startup: ${endpoint}`)
    try { if ((await fetch(endpoint)).ok) return } catch { /* starting */ }
    await sleep(100)
  }
  throw new Error(`Server not ready: ${endpoint}`)
}
async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(out, `${name}.png`), animations: 'disabled', scale: 'css' })
}
async function newPage() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'ar-EG', geolocation: { latitude: 30.0384, longitude: 31.2115 }, permissions: ['geolocation'] })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  return page
}
async function formLogin(page, id) {
  await page.goto(origin + '/login')
  await page.getByLabel('الرقم القومي', { exact: true }).fill(id)
  await page.getByLabel('كلمة المرور', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'دخول', exact: true }).click()
}
async function reportDetails(page, severity = 'low') {
  await page.goto(origin + '/report')
  await page.getByRole('button', { name: /التنمية المحلية/ }).click()
  await page.getByRole('button', { name: 'التالي', exact: true }).click()
  await page.getByRole('button', { name: 'قمامة متراكمة', exact: true }).click()
  if (severity === 'low') await page.locator('.sev').first().click()
  await page.getByRole('button', { name: 'التالي', exact: true }).click()
  await page.getByRole('button', { name: 'أكمل من غير صورة', exact: true }).click()
  await page.getByRole('heading', { name: 'مساعد الحالة' }).waitFor()
}
async function send(page, title) {
  await page.getByLabel('عنوان البلاغ').fill(title)
  await page.getByRole('button', { name: 'إرسال البلاغ', exact: true }).click()
  await page.getByRole('heading', { name: 'بلاغك وصل للجهة المسؤولة' }).waitFor()
}
async function api(method, endpoint, token, body) {
  const res = await fetch(apiUrl + '/api' + endpoint, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  assert.equal(res.ok, true, `${method} ${endpoint}`)
  return res.json()
}

try {
  const backend = run(process.execPath, ['server/index.js'], { NODE_ENV: 'test', DEMO_LOGIN: '1', REPORT_HELPER_API_KEY: '', LAZEM_DATA_DIR: dataDir, PORT: '8787' })
  await waitReady(apiUrl + '/api/auth/options', backend)
  const vite = run(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {})
  await waitReady(origin + '/api/auth/options', vite)
  browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined, headless: true, args: ['--no-sandbox'] })
  const citizen = await newPage()
  await citizen.goto(origin + '/login')
  await citizen.getByRole('tab', { name: 'سائح', exact: true }).waitFor()
  await citizen.getByLabel('الرقم القومي', { exact: true }).fill('30008190102345')
  await citizen.getByText(/مواليد.*الجيزة.*ذكر/).waitFor()
  await shot(citizen, '01-login-demo-identity')
  await citizen.getByLabel('كلمة المرور', { exact: true }).fill('123456')
  await citizen.getByRole('button', { name: 'دخول', exact: true }).click()
  await citizen.waitForURL('**/home')
  await citizen.goto(origin + '/menu')
  await citizen.getByRole('heading', { name: 'روابط سريعة', exact: true }).waitFor()
  assert.equal(await citizen.getByRole('heading', { name: 'حسابي', exact: true }).count(), 1)
  await shot(citizen, '02-menu-quick-links')

  const selfTitle = 'مخلّفات بسيطة على الرصيف قدام مدخل العمارة عند باب الحديقة'
  const officialTitle = 'صندوق قمامة كبير مكسور ويحتاج إصلاح من الحي'
  const regularTitle = 'قمامة متراكمة عند الناصية بجوار مدخل الحديقة'
  await reportDetails(citizen)
  await citizen.getByRole('button', { name: 'ابدأ', exact: true }).click()
  await citizen.getByRole('button', { name: /مخلّفات خفيفة وآمنة/ }).click()
  await citizen.getByRole('button', { name: /أيوه، أقدر أعملها بأمان/ }).click()
  await citizen.getByText('تقدر تعملها بنفسك', { exact: true }).waitFor()
  await shot(citizen, '03-helper-self-service')
  await send(citizen, selfTitle)

  await reportDetails(citizen, 'mid')
  await citizen.getByRole('button', { name: 'ابدأ', exact: true }).click()
  await citizen.getByRole('button', { name: 'شيء آخر', exact: true }).click()
  await citizen.getByLabel('اكتب الحالة بدون بيانات شخصية').fill('صندوق موجود على الطريق ومحتاج معدات من الحي')
  await citizen.getByRole('button', { name: 'اعرض النتيجة', exact: true }).click()
  await citizen.getByText('الحالة دي محتاجة جهة رسمية', { exact: true }).waitFor()
  await citizen.getByText(/42 نقطة/).waitFor()
  await shot(citizen, '04-helper-official-exemption')
  await send(citizen, officialTitle)
  assert.match(await citizen.locator('.ticket__row--gold').innerText(), /42/)

  await reportDetails(citizen)
  await send(citizen, regularTitle)
  assert.match(await citizen.locator('.ticket__row--gold').innerText(), /38/)
  await shot(citizen, '05-report-reduced-reward')

  const staff = await newPage()
  await formLogin(staff, '29505011234567')
  await staff.waitForURL('**/staff')
  const staffCard = staff.getByRole('button', { name: new RegExp(selfTitle) })
  await staffCard.waitFor()
  await staff.locator('.chips-row').first().evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await staffCard.locator('.chip--cluster').waitFor()
  const layout = await staffCard.evaluate((card) => {
    const title = card.querySelector('.report-card__title')
    const meta = card.querySelector('.report-card__meta')
    const code = card.querySelector('.queue-meta__code')
    return { titleLines: Math.round(title.clientHeight / parseFloat(getComputedStyle(title).lineHeight)), oneMetaLine: Math.abs(meta.querySelector('span').getBoundingClientRect().top - meta.lastElementChild.getBoundingClientRect().top) < 4, codeFits: code.getBoundingClientRect().right <= card.getBoundingClientRect().right }
  })
  assert.deepEqual(layout, { titleLines: 2, oneMetaLine: true, codeFits: true })
  await shot(staff, '06-staff-mobile-queue')
  await staffCard.click()
  await staff.getByLabel('سبب العلامة').selectOption('self_service')
  await staff.getByLabel('كان المفروض يعمل إيه في الحالة دي؟').fill('لو المخلّفات آمنة، ارفعها من الرصيف بجوانتي وحطها في صندوق قمامة قريب.')
  await staff.getByRole('button', { name: 'سجّل علامة الجودة' }).scrollIntoViewIfNeeded()
  await shot(staff, '07-staff-mark-quality')
  await staff.getByRole('button', { name: 'سجّل علامة الجودة' }).click()
  await staff.getByText(/علامة الجودة اتسجلت/).waitFor()
  await citizen.goto(origin + '/reports')
  await citizen.getByRole('link', { name: /تحذير شفوي: راجع الخطوات/ }).click()
  await citizen.getByRole('heading', { name: 'تحذير شفوي', exact: true }).waitFor()
  await citizen.getByText(/عند التحذير 3/).waitFor()
  await shot(citizen, '08-first-verbal-warning')

  await staff.getByRole('button', { name: new RegExp(regularTitle) }).click()
  await staff.getByRole('button', { name: /استلام البلاغ وبدء المعالجة/ }).click()
  await staff.getByRole('button', { name: 'جاري العمل', exact: true }).click()
  await staff.getByRole('button', { name: new RegExp(regularTitle) }).click()
  await staff.getByRole('button', { name: /تأكيد الحل وإضافة 38/ }).click()
  await citizen.goto(origin + '/wallet')
  await citizen.getByText(new RegExp(regularTitle)).waitFor()
  await citizen.getByText(new RegExp(regularTitle)).scrollIntoViewIfNeeded()
  await shot(citizen, '09-wallet-earned-coins')

  const tourist = await newPage()
  await tourist.goto(origin + '/login')
  await tourist.getByRole('tab', { name: 'سائح', exact: true }).click()
  await tourist.getByRole('combobox').selectOption('FR')
  await tourist.getByLabel('رقم الهوية الأجنبية التجريبي', { exact: true }).fill('FIXTURE-0001')
  await tourist.getByLabel('كلمة المرور', { exact: true }).fill('fixture-password')
  await tourist.getByLabel('اسم المستخدم', { exact: false }).fill('tourist_example')
  const photo = await sharp({ create: { width: 320, height: 180, channels: 3, background: '#b5baba' } }).png().toBuffer()
  await tourist.locator('input[type=file]').setInputFiles({ name: 'demo-passport-placeholder.png', mimeType: 'image/png', buffer: photo })
  await tourist.getByText('البيانات والصورة للاختبار فقط.', { exact: true }).click()
  await tourist.locator('.segmented').evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await shot(tourist, '10-tourist-signup')
  await tourist.getByRole('button', { name: 'إنشاء الحساب', exact: true }).click()
  await tourist.waitForURL('**/dashboard/tourist')
  await tourist.locator('.dash-head').getByText('tourist_example', { exact: true }).waitFor()
  await shot(tourist, '11-tourist-account-dashboard')

  const ctoken = await citizen.evaluate(() => localStorage.getItem('lazem.token'))
  const stoken = await staff.evaluate(() => localStorage.getItem('lazem.token'))
  for (let mark = 2; mark <= 5; mark++) {
    const { report } = await api('POST', '/reports', ctoken, { sector: 'local', category: 'garbage', severity: 'low', title: `بلاغ اختبار رقم ${mark}`, description: 'للاختبار فقط', address: 'موقع تجريبي', lat: 30.011, lng: 31.35 })
    await api('PATCH', `/reports/${report.id}`, stoken, { action: 'mark_quality', reason: 'not_priority', note: 'اسأل خدمة العملاء لو الموضوع استفسار ومفيش خطر مباشر.' })
  }
  await citizen.reload()
  await citizen.getByRole('heading', { name: 'إيقاف لمدة أسبوع', exact: true }).waitFor()
  await citizen.getByText('تقدر ترجع بعد', { exact: true }).waitFor()
  await shot(citizen, '12-account-timeout')
  console.log(`390×844 UI checks and screenshots passed in ${out}`)
} finally {
  await browser?.close()
  await Promise.all(children.map((child) => {
    if (child.exitCode !== null || child.signalCode) return undefined
    return new Promise((resolve) => { child.once('exit', resolve); child.kill() })
  }))
  await fs.rm(dataDir, { force: true, recursive: true })
}
