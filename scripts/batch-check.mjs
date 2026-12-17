import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const base = `http://127.0.0.1:${process.env.TEST_API_PORT || 8877}`
const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'lazem-batch-'))
const demoDir = path.join(parent, 'demo')
const prodDir = path.join(parent, 'prod')
const demoDb = path.join(demoDir, 'demo-db.json')
let server

async function start(dir, demo, production = false) {
  server = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, NODE_ENV: production ? 'production' : 'test', DEMO_LOGIN: demo ? '1' : '0', REPORT_HELPER_API_KEY: '', LAZEM_DATA_DIR: dir, PORT: new URL(base).port },
    stdio: 'inherit',
  })
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error('API stopped before startup')
    try {
      const res = await fetch(base + '/api/auth/options')
      assert.equal((await res.json()).demo, demo && !production)
      return
    } catch { await new Promise((resolve) => setTimeout(resolve, 80)) }
  }
  throw new Error('API startup timeout')
}

async function stop() {
  if (!server || server.exitCode !== null || server.signalCode) return
  const closed = new Promise((resolve) => server.once('exit', resolve))
  server.kill()
  await closed
}

async function request(method, endpoint, body, token, status = 200) {
  const res = await fetch(base + '/api' + endpoint, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  assert.equal(res.status, status, `${method} ${endpoint}`)
  return status === 404 ? {} : res.json()
}
const login = (nationalId, status = 200) => request('POST', '/auth/login', { nationalId, password: '123456' }, undefined, status)
const makeReport = (token, count, extra = {}) => request('POST', '/reports', {
  sector: 'local', category: 'garbage', severity: 'low', title: `بلاغ اختبار جودة رقم ${count}`, description: 'بيانات اختبار فقط', address: 'عنوان تجريبي', lat: 30.01, lng: 31.25, ...extra,
}, token)
const attemptMark = (staffToken, reportId, reason, status = 200) => request('PATCH', `/reports/${reportId}`, { action: 'mark_quality', reason, note: 'اختار المسار المناسب في مساعد الحالة قبل الإرسال.' }, staffToken, status)
const citizenId = '30008190102345'
const staffId = '29505011234567'

try {
  // A clean non-demo install has no demo identities. Production ignores the demo flag.
  await start(prodDir, true, true)
  await login(staffId, 401)
  await request('POST', '/auth/demo', { role: 'staff' }, undefined, 404)
  await request('POST', '/auth/tourist/signup', {}, undefined, 404)
  assert.equal(JSON.parse(await fs.readFile(path.join(prodDir, 'db.json'), 'utf8')).users.length, 0)
  await stop()

  await start(demoDir, true)
  const citizen = await login(citizenId)
  const staff = await login(staffId)
  const otherSector = await login('29811231234561')
  const allOther = ['30203021234563', '29703151234569', '29309201234571', '30811251234577', '29605151234569', '29508201234566', '28811030145677', '29901011234583']
  for (const id of allOther) assert.ok((await login(id)).token)
  const user = citizen.user.id
  const self = (await makeReport(citizen.token, 'مساعدة ذاتية', { helperAnswers: [{ id: 'simple' }, { id: 'safe' }] })).report
  assert.equal(self.caseHelper.verdict, 'self')
  assert.ok(self.caseHelper.steps.length > 1)
  assert.equal(self.points, 38)
  const official = (await makeReport(citizen.token, 'مساعدة جهة', { helperAnswers: [{ id: 'other', text: 'مخلفات مجهولة في مكان عام' }] })).report
  assert.equal(official.caseHelper.verdict, 'official')
  assert.equal(official.points, 28.5)
  await attemptMark(staff.token, official.id, 'self_service', 409)
  await attemptMark(otherSector.token, self.id, 'false', 403)
  await attemptMark(citizen.token, self.id, 'false', 403)

  const report = (await makeReport(citizen.token, 'حل')).report
  await request('PATCH', `/reports/${report.id}`, { action: 'accept' }, staff.token)
  assert.equal((await request('PATCH', `/reports/${report.id}`, { action: 'resolve' }, staff.token)).pointsAwarded, 38)
  assert.equal((await request('PATCH', `/reports/${official.id}`, { action: 'resolve' }, staff.token)).pointsAwarded, 28.5)
  await request('PATCH', `/reports/${official.id}`, { action: 'resolve' }, staff.token, 409)

  const queue = await request('GET', '/staff/reports', undefined, staff.token)
  const cluster = queue.clusters.find((item) => item.openCount > 1)
  assert.ok(cluster, 'seeded cluster remains visible')
  const clusterResult = await request('POST', '/staff/clusters/resolve', { ids: cluster.reportIds }, staff.token)
  assert.equal(clusterResult.awarded, 56)
  const completedCluster = await request('GET', '/staff/reports', undefined, staff.token)
  assert.equal(completedCluster.reports.filter((r) => cluster.reportIds.includes(r.id) && r.duplicate).length, clusterResult.resolved - 1)

  const photo = 'data:image/png;base64,' + (await sharp({ create: { width: 320, height: 180, channels: 3, background: '#e5c24b' } }).png().toBuffer()).toString('base64')
  const form = { nationalId: 'TEST-0001', countryCode: 'FR', password: 'fixture-password', username: 'tourist_fixture', passportPhoto: photo, prototypeAcknowledged: true }
  await request('POST', '/auth/tourist/signup', { ...form, countryCode: 'ZZ' }, undefined, 400)
  await request('POST', '/auth/tourist/signup', { ...form, nationalId: 'X' }, undefined, 400)
  await request('POST', '/auth/tourist/signup', { ...form, passportPhoto: 'data:image/png;base64,AQID' }, undefined, 400)
  await request('POST', '/auth/tourist/signup', { ...form, prototypeAcknowledged: false }, undefined, 400)
  const tourist = await request('POST', '/auth/tourist/signup', form)
  assert.equal(tourist.user.role, 'tourist')
  assert.equal(tourist.user.countryCode, 'FR')
  assert.equal(tourist.user.nationalId, '')
  assert.equal(tourist.user.points, 50)
  assert.ok(!(await fs.readFile(demoDb, 'utf8')).includes(form.nationalId))
  assert.ok(!(await fs.readFile(demoDb, 'utf8')).includes(photo))
  const exported = await request('GET', '/account/export', undefined, tourist.token)
  assert.ok(!JSON.stringify(exported).includes('touristIdDigest'))
  assert.ok(!JSON.stringify(exported).includes('passportFixture'))
  const back = await request('POST', '/auth/login', { nationalId: form.nationalId, countryCode: form.countryCode, password: form.password })
  assert.equal(back.user.id, tourist.user.id)

  const points = (await request('GET', '/wallet', undefined, citizen.token)).points
  const first = (await attemptMark(staff.token, self.id, 'self_service')).report.quality
  assert.equal(first.count, 1)
  assert.equal(first.deducted, 0)
  assert.equal(first.title, 'تحذير شفوي')
  await attemptMark(staff.token, self.id, 'self_service', 409)
  assert.equal((await request('GET', '/wallet', undefined, citizen.token)).points, points)
  let citizenToken = citizen.token
  for (let step = 2; step <= 12; step++) {
    const row = (await makeReport(citizenToken, step)).report
    const walletBefore = (await request('GET', '/wallet', undefined, citizenToken)).points
    const { report: { quality } } = await attemptMark(staff.token, row.id, step % 2 ? 'false' : 'not_priority')
    assert.equal(quality.count, step)
    const expectedPercent = { 3: 30, 5: 50, 7: 50, 10: 100 }[step] ?? 0
    assert.equal(quality.deducted, Math.floor(walletBefore * expectedPercent * 4 / 100) / 4)
    if ([5, 7, 10].includes(step)) {
      const result = await login(citizenId, 403)
      assert.equal(result.restriction.count, step)
      assert.equal(result.restriction.until, quality.until)
      assert.equal((await request('GET', '/bootstrap', undefined, citizenToken, 403)).code, 'REPORT_RESTRICTION')
      const remaining = Date.parse(quality.until) - Date.now()
      const day = 86_400_000
      assert.ok(step === 10 ? remaining > 179 * day && remaining < 185 * day : Math.abs(remaining - (step === 5 ? 7 : 21) * day) < 60_000)
      await stop()
      await start(demoDir, true)
      assert.equal((await request('GET', '/bootstrap', undefined, citizenToken, 403)).restriction.until, quality.until)
      // Move forward in the isolated fixture after confirming the restriction survives restart.
      await stop()
      const state = JSON.parse(await fs.readFile(demoDb, 'utf8'))
      const account = state.users.find((x) => x.id === user)
      assert.equal(account.points, walletBefore - quality.deducted)
      account.reportRestriction.until = new Date(Date.now() - 1000).toISOString()
      await fs.writeFile(demoDb, JSON.stringify(state))
      await start(demoDir, true)
      citizenToken = (await login(citizenId)).token
    }
    if (step === 12) {
      assert.equal(quality.complaintReview, true)
      assert.equal((await request('GET', '/bootstrap', undefined, citizenToken)).user.reportQuality.complaintReview, true)
    }
  }
  await stop()

  // A legacy database can contain seeded users even though new non-demo databases are empty.
  await fs.copyFile(demoDb, path.join(prodDir, 'db.json'))
  await start(prodDir, false)
  await login(staffId, 401)
  await request('GET', '/staff/reports', undefined, staff.token, 401)
  console.log('Batch checks passed: demo gating, 11 README/demo account logins, rules, rewards, cluster, upload, warnings, restart and complaint review.')
} finally {
  await stop()
  await fs.rm(parent, { recursive: true, force: true })
}
