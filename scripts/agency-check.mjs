import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'
import { emergencyContacts, getAgency } from '../server/agencies.js'

const out = process.env.SHOT_DIR || ''
const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lazem-agencies-'))
const apiOrigin = 'http://127.0.0.1:8787'
const webOrigin = 'http://127.0.0.1:4173'
const children = []
const phones = JSON.parse(await fs.readFile('src/shared/egypt-hotlines.json', 'utf-8'))
const routing = JSON.parse(await fs.readFile('src/shared/agency-routing.json', 'utf-8'))
const ministry = 'police_emergency'
const civil = 'civil_docs' // Same legacy sector, separate queue.
const reviewRows = phones.filter((row) => row.app_status === 'review_before_activating')
let browser

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
function start(file, args = [], env = {}) {
  const processChild = spawn(process.execPath, [file, ...args], { env: { ...process.env, ...env }, stdio: 'inherit' })
  children.push(processChild)
  return processChild
}
async function waitReady(origin, child) {
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error(`Process stopped: ${origin}`)
    try { if ((await fetch(origin + '/api/auth/options')).ok) return } catch { /* Starting */ }
    await sleep(100)
  }
  throw new Error(`No API response: ${origin}`)
}
async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode) return
  const closed = new Promise((resolve) => child.once('exit', resolve))
  child.kill()
  await closed
}
async function request(method, endpoint, { token, body, status = 200, origin = apiOrigin } = {}) {
  const res = await fetch(origin + '/api' + endpoint, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  assert.equal(res.status, status, `${method} ${endpoint}`)
  return status === 404 ? {} : res.json()
}
const login = (role, agencyId) => request('POST', '/auth/demo', { body: { role, agencyId } })
const queue = (token) => request('GET', '/staff/reports', { token })
const create = (token, index, extras = {}, status = 200) => request('POST', '/reports', { token, status, body: {
  sector: 'local', category: 'garbage', severity: 'low', title: `بلاغ اختبار آلي ${index}`, description: 'بيانات اختبار',
  address: 'موقع اختباري', lat: 30.0209, lng: 31.326, ...extras,
} })
async function newPage() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'ar-EG', geolocation: { latitude: 30.0384, longitude: 31.2115 }, permissions: ['geolocation'] })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  return page
}
async function capture(page, filename) {
  if (!out) return
  await page.evaluate(() => document.fonts.ready)
  await fs.mkdir(out, { recursive: true })
  await page.screenshot({ path: path.join(out, filename), animations: 'disabled', scale: 'css' })
}

try {
  assert.equal(phones.length, 81)
  assert.equal(Object.keys(routing).length, 58)
  assert.equal(new Set(phones.map((row) => row.service_id)).size, 73)
  assert.equal(reviewRows.length, 4)
  assert.deepEqual(reviewRows.map((row) => row.number).sort(), ['0227956303', '136', '15999', '15999'])
  const services = Object.values(routing).flatMap((agency) => agency.services)
  assert.equal(services.length, new Set(services).size)
  assert.deepEqual(services.sort(), [...new Set(phones.map((line) => line.service_id))].sort())
  assert.equal(new Set(Object.values(routing).map((agency) => agency.name)).size, 58)
  assert.ok(phones.every(({ source_url }) => ['http:', 'https:'].includes(new URL(source_url).protocol)))
  for (const [id, agency] of Object.entries(routing)) {
    assert.ok(agency.services.includes(id))
    for (const line of phones.filter((row) => agency.services.includes(row.service_id))) assert.equal(line.agency_ar, agency.name)
  }
  assert.ok(emergencyContacts.every(({ number }) => !reviewRows.some((row) => row.number === number)))
  assert.equal(emergencyContacts.find((row) => row.serviceId === 'traffic_accidents')?.number, '01221110000')
  assert.equal(getAgency(ministry).sector, getAgency(civil).sector)

  const api = start('server/index.js', [], { NODE_ENV: 'test', DEMO_LOGIN: '1', REPORT_HELPER_API_KEY: '', LAZEM_DATA_DIR: dataDir, PORT: '8787' })
  await waitReady(apiOrigin, api)
  const preview = start('node_modules/vite/bin/vite.js', ['preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'])
  await waitReady(webOrigin, preview)
  browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined, headless: true })
  const page = await newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto(webOrigin + '/login')
  await page.getByRole('button', { name: 'مواطن', exact: true }).click()
  await page.waitForURL('**/home')
  assert.equal(await page.locator('a[href="tel:136"]').count(), 0)
  await page.getByRole('link', { name: 'دليل الجهات' }).click()
  await page.locator('.agency-line').first().waitFor()
  assert.equal(await page.locator('.agency-line').count(), 81)
  const dashboardPaths = await page.locator('.agency-text-link').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  assert.deepEqual(new Set(dashboardPaths), new Set(Object.keys(routing).map((id) => `/agencies/${id}`)))
  assert.deepEqual(await page.locator('.agency-group h2 > span').allTextContents(), [' طوارئ', ' شكاوى', ' استفسارات'])
  assert.equal(await page.locator('.agency-line').filter({ hasText: 'تحت المراجعة' }).count(), 4)
  await capture(page, '01-agencies-directory.png')

  const search = page.getByRole('searchbox')
  await search.fill('١٥٩٩٩')
  assert.equal(await page.locator('.agency-line').count(), 2)
  await page.getByRole('button', { name: 'طوارئ', exact: true }).click()
  assert.equal(await page.locator('.agency-line').count(), 0)
  await page.getByRole('button', { name: 'الكل', exact: true }).click()
  await search.fill('وزارة الداخليه')
  assert.equal(await page.getByRole('link', { name: 'وزارة الداخلية', exact: true }).count(), 1)
  await page.getByRole('link', { name: 'وزارة الداخلية', exact: true }).click()
  assert.equal(await page.locator('a[href="tel:122"]').count(), 1)
  await page.getByText('مش بيتبعت للحكومة أو للكول سنتر.', { exact: false }).waitFor()
  await page.getByRole('link', { name: 'بلاغ للجهة دي' }).waitFor()
  await capture(page, '02-interior-agency-dashboard.png')
  await page.getByRole('link', { name: 'بلاغ للجهة دي' }).click()
  await page.getByText('الجهة المستلمة').waitFor()
  assert.equal(await page.getByRole('heading', { name: 'البلاغ على قطاع إيه؟' }).count(), 0)
  assert.equal(await page.locator('.agency-prefill strong').textContent(), 'وزارة الداخلية')
  await capture(page, '03-prefilled-agency-report.png')
  await page.getByRole('button', { name: 'شرطة النجدة', exact: true }).click()
  await page.locator('.sev').first().click()
  await page.getByRole('button', { name: 'التالي', exact: true }).click()
  await page.getByRole('button', { name: 'أكمل من غير صورة', exact: true }).click()
  await page.getByRole('heading', { name: 'مساعد الحالة' }).waitFor()
  const title = 'بلاغ تجريبي لوزارة الداخلية'
  await page.getByLabel('عنوان البلاغ').fill(title)
  await page.getByRole('button', { name: 'إرسال البلاغ', exact: true }).click()
  await page.getByRole('heading', { name: 'بلاغك وصل للجهة المسؤولة' }).waitFor()
  const code = await page.locator('.ticket__row').first().locator('strong').textContent()
  await page.getByRole('button', { name: 'متابعة البلاغ' }).click()
  const report = page.locator('.report-card').filter({ hasText: title })
  assert.equal(await report.locator('.report-agency-name').textContent(), 'وزارة الداخلية')
  await report.getByRole('button', { name: new RegExp(title) }).click()
  await report.locator('.timeline').getByText('تم استلام البلاغ في طابور وزارة الداخلية', { exact: false }).waitFor()

  for (const row of reviewRows) {
    const id = Object.entries(routing).find(([, agency]) => agency.services.includes(row.service_id))[0]
    await page.goto(webOrigin + '/agencies/' + id)
    const underReview = page.locator('.agency-line').filter({ hasText: row.number })
    await underReview.getByText('تحت المراجعة').waitFor()
    assert.equal(await underReview.locator('a[href^="tel:"]').count(), 0)
  }
  assert.deepEqual(errors, [])
  const employee = await newPage()
  await employee.goto(webOrigin + '/login')
  await employee.getByText('تجربة طابور جهة', { exact: true }).click()
  await employee.getByLabel('الجهة', { exact: true }).selectOption(ministry)
  await employee.getByRole('button', { name: 'ادخل كموظف تجريبي للجهة' }).click()
  await employee.waitForURL('**/staff')
  const staffReport = employee.locator('.report-card').filter({ hasText: title })
  await staffReport.waitFor()
  assert.equal(await staffReport.locator('.queue-meta__code').textContent(), code)
  await capture(employee, '04-interior-staff-queue.png')
  await staffReport.click()
  await employee.getByRole('button', { name: 'استلام البلاغ وبدء المعالجة' }).click()
  await employee.getByRole('button', { name: 'جاري العمل', exact: true }).click()
  await staffReport.click()
  await employee.getByRole('button', { name: 'تأكيد الحل وإضافة 38 نقطة' }).click()
  await employee.getByText(/تم تأكيد الحل.*38 نقطة/).waitFor()
  await page.goto(webOrigin + '/reports')
  await page.locator('.report-card').filter({ hasText: title }).getByRole('button').click()
  await page.locator('.report-card').filter({ hasText: title }).getByText('+38 نقطة اتضافت', { exact: false }).waitFor()

  const citizen = await login('citizen')
  const ministryStaff = await login('staff', ministry)
  const civilStaff = await login('staff', civil)
  const sectorStaff = await login('staff')
  const caseWithoutOffice = await create(citizen.token, 'قطاع', { lat: 30.02, lng: 31.325 })
  assert.equal(caseWithoutOffice.report.agencyId, undefined)
  assert.ok((await queue(sectorStaff.token)).reports.some((r) => r.id === caseWithoutOffice.report.id))
  assert.ok(!(await queue(ministryStaff.token)).reports.some((r) => r.id === caseWithoutOffice.report.id))
  const normal = { agencyId: ministry, sector: 'police', category: 'police_emergency' }
  await create(citizen.token, 'جهة غير موجودة', { ...normal, agencyId: 'missing' }, 400)
  await create(citizen.token, 'خدمة في جهة تانية', { ...normal, category: 'civil_docs' }, 400)
  const clusterIds = []
  for (let i = 0; i < 5; i++) {
    const item = await create(citizen.token, i, { ...normal, ...(i === 0 ? { helperAnswers: [{ id: 'official' }] } : {}) })
    assert.equal(item.report.agencyId, ministry)
    assert.equal(item.report.sector, 'police')
    assert.equal(item.report.points, i === 0 ? 28.5 : 38)
    clusterIds.push(item.report.id)
  }
  const civilReport = (await create(citizen.token, 'جهة تانية', { agencyId: civil, sector: 'police', category: 'civil_docs', severity: 'high' })).report
  assert.equal(civilReport.points, 75)
  assert.ok((await queue(civilStaff.token)).reports.some((r) => r.id === civilReport.id))
  assert.ok(!(await queue(civilStaff.token)).reports.some((r) => clusterIds.includes(r.id)))
  assert.ok(!(await queue(sectorStaff.token)).reports.some((r) => clusterIds.includes(r.id)))
  assert.ok(!(await request('GET', '/dashboard', { token: civilStaff.token })).reports.some((r) => clusterIds.includes(r.id)))
  await request('PATCH', `/reports/${clusterIds[0]}`, { token: civilStaff.token, body: { action: 'accept' }, status: 403 })
  await request('POST', '/staff/clusters/resolve', { token: civilStaff.token, body: { ids: clusterIds }, status: 409 })
  const clusters = (await queue(ministryStaff.token)).clusters
  const cluster = clusters.find((item) => item.reportIds.includes(clusterIds[0]))
  assert.ok(cluster)
  assert.deepEqual(new Set(cluster.reportIds), new Set(clusterIds))
  assert.equal((await request('POST', '/staff/clusters/resolve', { token: ministryStaff.token, body: { ids: cluster.reportIds } })).awarded, 28.5)
  const resolved = (await queue(ministryStaff.token)).reports.filter((r) => clusterIds.includes(r.id))
  assert.equal(resolved.filter((r) => r.status === 'resolved' && r.duplicate).length, 4)
  const points = (await request('GET', '/bootstrap', { token: citizen.token })).transactions
  assert.equal(points.filter((tx) => clusterIds.includes(tx.id.replace(/^tx_/, ''))).length, 1)

  // Non-demo has no agency staff entry point and does not accept agency-routed reports.
  const prodOrigin = 'http://127.0.0.1:8879'
  const prod = start('server/index.js', [], { NODE_ENV: 'production', DEMO_LOGIN: '1', LAZEM_DATA_DIR: path.join(dataDir, 'production'), PORT: '8879' })
  await waitReady(prodOrigin, prod)
  await request('POST', '/auth/demo', { origin: prodOrigin, body: { role: 'staff', agencyId: ministry }, status: 404 })
  const prodUser = await request('POST', '/auth/signup', { origin: prodOrigin, body: { nationalId: '30001010000005', phone: '01000000005', email: 'demo@example.invalid', password: 'sample-only', username: 'agency_test' } })
  await request('POST', '/reports', { origin: prodOrigin, token: prodUser.token, body: normal, status: 403 })
  console.log(`Agency checks passed: 81 records, 73 service IDs, 58 dashboards, 4 withheld rows, UI delivery ${code}, queue isolation, legacy queue, single cluster award, demo-only gate.`)
} finally {
  await browser?.close()
  await Promise.all(children.map(stop))
  await fs.rm(dataDir, { recursive: true, force: true })
}
