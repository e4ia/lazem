// فحص أمني آلي: كل بند في تقرير المراجعة اللي اتقفل، بيتأكد هنا إنه بيسلك صح فعلًا.
// بيقوم السيرفر بنسخة ديمو على مجلد مؤقت، وبيشتغل على الـ API نفسه.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'

const port = process.env.TEST_API_PORT || 8899
const base = `http://127.0.0.1:${port}`
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'lazem-sec-'))
let server
const results = []

async function start() {
  server = spawn(process.execPath, ['server/index.js'], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DEMO_LOGIN: '1',
      LAZEM_DATA_DIR: dir,
      LAZEM_RATE_LIMIT_SCALE: '20',
      PORT: String(port),
    },
    stdio: 'inherit',
  })
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw new Error('API stopped before startup')
    try {
      const res = await fetch(base + '/api/auth/options')
      if (res.ok) return
    } catch { /* لسه بيقوم */ }
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('API startup timeout')
}

async function stop() {
  if (!server || server.exitCode !== null) return
  const closed = new Promise((r) => server.once('exit', r))
  server.kill()
  await closed
}

async function call(method, endpoint, body, token, status = 200) {
  const res = await fetch(base + '/api' + endpoint, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  const text = await res.text()
  let data = {}
  try { data = text ? JSON.parse(text) : {} } catch { data = { raw: text } }
  assert.equal(res.status, status, `${method} ${endpoint} -> ${res.status} ${text.slice(0, 200)}`)
  return data
}

const login = async (nationalId, extra = {}) =>
  (await call('POST', '/auth/login', { nationalId, password: '123456', ...extra })).token

// ---------- TOTP للمصادقة الثنائية ----------
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
function base32Decode(str) {
  let bits = 0
  let value = 0
  const out = []
  for (const ch of String(str).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    value = (value << 5) | B32.indexOf(ch)
    bits += 5
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8 }
  }
  return Buffer.from(out)
}
function totp(secret, stepOffset = 0) {
  const counter = Math.floor(Date.now() / 1000 / 30) + stepOffset
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(counter))
  const hmac = crypto.createHmac('sha1', base32Decode(secret)).update(buf).digest()
  const offset = hmac[hmac.length - 1] & 0xf
  const bin = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3]
  return String(bin % 1000000).padStart(6, '0')
}

function pass(name) { results.push({ name, ok: true }) }

const CITIZEN = '30008190102345'
const STAFF_LOCAL = '29505011234567'
const STAFF_HEALTH = '29811231234561'
const SARA = '30203021234563'
const TEACHER = '29309201234571'
const DEV = '29605151234569'
const POLICE = '29703151234569'

// العشرة حسابات التجريبية لازم تدخل بكلمة 123456 زي ما الـ README بيقول
const DEMO_IDS = [
  '30008190102345', '29505011234567', '29811231234561', '30203021234563', '29703151234569',
  '29309201234571', '30811251234577', '29605151234569', '29508201234566', '28811030145677',
]

try {
  await start()

  // 0) حسابات الديمو والـ README
  for (const id of DEMO_IDS) {
    const token = await login(id)
    assert.ok(token, `demo login failed for ${id}`)
  }
  const demoRole = await call('POST', '/auth/demo', { role: 'citizen' })
  assert.ok(demoRole.token, 'demo role login must work')
  pass('العشرة حسابات التجريبية + دخول الدور التجريبي')

  let citizen = await login(CITIZEN)

  // 1) البيانات الحساسة مقنّعة في الردود العادية
  const me = (await call('GET', '/me', undefined, citizen)).user
  assert.ok(me.nationalId.includes('•'), 'nationalId should be masked')
  assert.ok(me.phone.includes('•'), 'phone should be masked')
  const res0 = await fetch(base + '/api/me', { headers: { Authorization: `Bearer ${citizen}` } })
  assert.equal(res0.headers.get('cache-control'), 'no-store')
  pass('المعرّفات مقنّعة + no-store')

  // 2) التسجيل: معلّق لحد تأكيد رقم الموبايل
  const newId = '29912310123451'
  const weak = await fetch(base + '/api/auth/signup', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nationalId: newId, phone: '01099998888', email: 'new@example.com', password: 'short123456', username: 'newuser1' }),
  })
  assert.equal(weak.status, 400, 'password under 12 must be rejected')
  const signup = await call('POST', '/auth/signup', {
    nationalId: newId, phone: '01099998888', email: 'new@example.com',
    password: 'correct-horse-battery', username: 'newuser1',
  })
  assert.equal(signup.token, undefined, 'signup must not hand out a session')
  assert.ok(signup.pending && signup.demoCode)
  await call('POST', '/auth/login', { nationalId: newId, password: 'correct-horse-battery' }, undefined, 403)
  await call('POST', '/auth/signup/verify', { nationalId: newId, code: '000000' }, undefined, 400)
  const verified = await call('POST', '/auth/signup/verify', { nationalId: newId, code: signup.demoCode })
  assert.ok(verified.token)
  const bootNew = await call('GET', '/bootstrap', undefined, verified.token)
  assert.equal(bootNew.transactions.filter((t) => t.title.includes('ترحيبي')).length, 1)
  // رقم مسجل: نفس الرد العام من غير كود أو جلسة
  const dup = await call('POST', '/auth/signup', {
    nationalId: newId, phone: '01099998888', email: 'new@example.com',
    password: 'correct-horse-battery', username: 'newuser2',
  })
  assert.equal(dup.pending, true)
  assert.equal(dup.token, undefined)
  assert.equal(dup.demoCode, undefined)
  pass('التسجيل معلّق لحد تأكيد الموبايل + رد عام للأرقام المسجلة')

  // 3) Web Push: مفيش طلبات لعناوين غير موثوقة
  for (const endpoint of ['http://169.254.169.254/latest/meta-data', 'https://internal.example.com/push', 'https://fcm.googleapis.com.evil.test/x', 'https://127.0.0.1/push']) {
    await call('POST', '/push/subscribe', { subscription: { endpoint, keys: { p256dh: crypto.randomBytes(65).toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } } }, citizen, 400)
  }
  await call('POST', '/push/subscribe', { subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'x', auth: 'y' } } }, citizen, 400)
  const goodSub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc123', keys: { p256dh: crypto.randomBytes(65).toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } }
  await call('POST', '/push/subscribe', { subscription: goodSub }, citizen)
  pass('Web Push: عناوين مزودين معروفين بس + تحقق المفاتيح')

  // 4) تسجيل خروج جهاز بيبطّل الجلسة
  const second = await login(CITIZEN)
  const devices = (await call('GET', '/devices', undefined, second)).devices
  const other = devices.find((d) => !d.current)
  assert.ok(other, 'expected another device')
  await call('POST', `/devices/${other.id}/signout`, {}, second)
  await call('GET', '/me', undefined, citizen, 401)
  citizen = await login(CITIZEN)
  pass('تسجيل خروج الجهاز بيبطّل الجلسة فعلًا')

  // 5) نطاق أدوار الموظفين
  const police = await login(POLICE)
  const policeDash = await call('GET', '/dashboard', undefined, police)
  assert.ok(policeDash.reports.length > 0)
  assert.ok(policeDash.reports.every((r) => r.station === 'قسم الدقي'), 'police sees only own station')
  assert.ok(!policeDash.reports.some((r) => r.id === 'sec_3'))
  await call('POST', '/dashboard/action', { kind: 'close-report', id: 'sec_3' }, police, 403)
  await call('POST', '/dashboard/action', { kind: 'approve-assistance', id: 'as_2' }, police, 403)
  const teacher = await login(TEACHER)
  const tDash = await call('GET', '/dashboard', undefined, teacher)
  assert.ok(tDash.classes.every((c) => c.teacherId === 'u_teacher'))
  await call('POST', '/dashboard/action', { kind: 'approve-points', id: 'st_9' }, teacher, 404)
  pass('نطاق الشرطي/المدرس محصور في وحدته وفصوله')

  // 6) مبادرات: المعلّق مش منشور، والمراجعة لنطاق التنمية المحلية
  const localStaff = await login(STAFF_LOCAL)
  const healthStaff = await login(STAFF_HEALTH)
  const sara = await login(SARA)
  const ini = (await call('POST', '/initiatives', {
    title: 'تنظيف شارع التجربة', place: 'الدقي',
    description: 'شغل تجريبي على الشارع لمدة يوم كامل مع صور قبل وبعد', beforePhoto: null, afterPhoto: null,
  }, citizen)).initiative
  const saraList = await call('GET', '/initiatives', undefined, sara)
  assert.ok(!saraList.items.some((i) => i.id === ini.id), 'pending initiative must stay private')
  const staffList = await call('GET', '/initiatives', undefined, localStaff)
  assert.equal(staffList.canReview, true)
  assert.ok(staffList.items.some((i) => i.id === ini.id))
  const healthList = await call('GET', '/initiatives', undefined, healthStaff)
  assert.equal(healthList.canReview, false)
  assert.ok(!healthList.items.some((i) => i.id === ini.id))
  await call('POST', `/initiatives/${ini.id}/review`, { action: 'approve' }, healthStaff, 403)
  await call('POST', `/initiatives/${ini.id}/review`, { action: 'approve' }, localStaff)
  const afterList = await call('GET', '/initiatives', undefined, sara)
  assert.ok(afterList.items.some((i) => i.id === ini.id))
  pass('المبادرات: معلّقة لحد الموافقة + مراجعة بنطاق القطاع')

  // 7) العيلة: مفيش كشف أرقام، وموافقة متبادلة، وتصدير محدود
  const unknown = await call('POST', '/family/link', { method: 'phone', value: '01000000000', relation: 'أخ' }, citizen)
  const known = await call('POST', '/family/link', { method: 'phone', value: '01555667788', relation: 'أخ' }, citizen)
  assert.equal(unknown.message, known.message)
  assert.deepEqual(Object.keys(unknown).sort(), Object.keys(known).sort())
  assert.equal(known.member, undefined)
  const famA = await call('GET', '/family', undefined, citizen)
  assert.ok(!famA.members.some((m) => m.name === 'سارة عبد الله' && m.status === 'pending'))
  const famB = await call('GET', '/family', undefined, sara)
  const incoming = famB.members.find((m) => m.status === 'pending' && m.requestedBy === 'them')
  assert.ok(incoming, 'other side must get a pending request')
  assert.equal(incoming.phone, '')
  assert.equal(incoming.lat, null)
  await call('POST', `/family/${incoming.id}/respond`, { action: 'accept' }, sara)
  const famA2 = await call('GET', '/family', undefined, citizen)
  const link = famA2.members.find((m) => m.status === 'accepted' && m.name === 'سارة عبد الله')
  assert.ok(link, 'approval must open the record for the requester too')
  const famB2 = await call('GET', '/family', undefined, sara)
  assert.ok(famB2.members.some((m) => m.status === 'accepted' && m.name === 'مهيب أحمد'))
  await call('POST', `/family/${link.id}/remove`, {}, citizen)
  const famB3 = await call('GET', '/family', undefined, sara)
  assert.ok(!famB3.members.some((m) => m.name === 'مهيب أحمد'))
  const exportData = await call('GET', '/account/export', undefined, citizen)
  assert.ok(exportData.family.every((f) => !f.phone || f.status === 'accepted'))
  pass('العيلة: موافقة متبادلة، رفض/شيل للطرفين، مفيش كشف أرقام')

  // 8) خصوصية صاحب البلاغ للموظف
  const reports = (await call('GET', '/staff/reports', undefined, localStaff)).reports
  assert.ok(reports.length > 0)
  assert.ok(reports.every((r) => !r.ownerPhone), 'staff must not get reporter phone by default')
  pass('الموظف مش بيشوف تليفون صاحب البلاغ افتراضيًا')

  // 9) مفتاح الذكاء الاصطناعي إداري بس
  await call('PATCH', '/settings', { aiKey: 'AIzaSy' + 'x'.repeat(30) }, localStaff, 403)
  const dev = await login(DEV)
  await call('PATCH', '/settings', { aiKey: 'AIzaSy' + 'x'.repeat(30) }, dev)
  const settings = await call('GET', '/settings', undefined, dev)
  assert.equal(settings.ai.configured, true)
  assert.equal(JSON.stringify(settings).includes('AIzaSy'), false)
  const dbRaw = JSON.parse(await fs.readFile(path.join(dir, 'demo-db.json'), 'utf8'))
  assert.ok(!JSON.stringify(dbRaw).includes('AIzaSy'), 'AI key must be encrypted at rest')
  pass('مفتاح AI للمطوّر بس + مشفّر على القرص')

  // 10) المصادقة الثنائية: الكود ما يتستعملش مرتين
  const setup = await call('POST', '/account/2fa/setup', {}, citizen)
  await call('POST', '/account/2fa/enable', { code: setup.demoCode }, citizen)
  await call('POST', '/auth/login', { nationalId: CITIZEN, password: '123456', code: setup.demoCode }, undefined, 401)
  const fresh = await call('POST', '/auth/login', { nationalId: CITIZEN, password: '123456', code: totp(setup.secret, 1) })
  citizen = fresh.token
  // نفس الكود اللي دخل بيه ما يشتغلش تاني
  await call('POST', '/auth/login', { nationalId: CITIZEN, password: '123456', code: totp(setup.secret, 1) }, undefined, 401)
  pass('TOTP: منع إعادة استخدام الكود')

  // 11) كود الطالب/المعلم
  const student = await call('GET', '/school/lookup?code=ST-GZ-2207', undefined, citizen)
  assert.equal(student.kind, 'student')
  assert.equal(student.school.name, 'مدرسة الجيزة الإعدادية المشتركة')
  assert.ok(student.level.className && student.level.label)
  assert.ok(student.notices.length > 0)
  assert.equal(JSON.stringify(student).includes(CITIZEN), false)
  // مش صاحب الكود: مفيش اسم ولا درجات — المدرسة والمستوى والإعلانات بس
  assert.equal(student.mine, false)
  assert.equal(student.holder, '')
  assert.equal(student.grades, undefined)
  const studentToken = await login('30811251234577')
  const own = await call('GET', '/school/lookup?code=ST-GZ-2207', undefined, studentToken)
  assert.equal(own.mine, true)
  assert.ok(own.holder.length > 0)
  const teacherLookup = await call('GET', '/school/lookup?code=T-GZ-1409', undefined, citizen)
  assert.equal(teacherLookup.kind, 'teacher')
  assert.ok(teacherLookup.school.name)
  await call('GET', '/school/lookup?code=ST-ZZ-9999', undefined, citizen, 404)
  await call('GET', '/school/lookup?code=%3Cscript%3E', undefined, citizen, 400)
  pass('كود الطالب/المعلم بيرجّع المدرسة والمستوى والإعلانات بس')

  // 12) طلب موظف حكومي: معلّق لحد موافقة موظف الجهة أو المطوّر
  const applicant = verified.token
  const application = await call('POST', '/staff/application', { agencyId: 'education', employeeNumber: 'EMP-1234' }, applicant)
  assert.equal(application.application.status, 'pending')
  const stillCitizen = (await call('GET', '/me', undefined, applicant)).user
  assert.equal(stillCitizen.role, 'citizen')
  assert.equal(stillCitizen.agencyId, null)
  await call('GET', '/staff/reports', undefined, applicant, 403)
  await call('POST', `/staff/applications/${application.application.id}/review`, { action: 'approve' }, applicant, 403)
  await call('POST', `/staff/applications/${application.application.id}/review`, { action: 'approve' }, localStaff, 403)
  const devView = await call('GET', '/staff/application', undefined, dev)
  assert.ok(devView.canReview)
  assert.ok(devView.pendingReview.some((a) => a.id === application.application.id))
  await call('POST', `/staff/applications/${application.application.id}/review`, { action: 'approve' }, dev)
  const nowStaff = (await call('GET', '/me', undefined, applicant)).user
  assert.equal(nowStaff.role, 'staff')
  assert.equal(nowStaff.agencyId, 'education')
  pass('طلب الموظف معلّق، والصلاحية بتتفعّل بعد موافقة جهة/مطوّر بس')

  // 13) حدود جسم الطلب
  const big = await fetch(base + '/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nationalId: '123', password: 'x'.repeat(300 * 1024) }),
  })
  assert.equal(big.status, 413)
  pass('جسم الطلب الأكبر من 256 كيلوبايت بيترفض')

  // 14) حذف الحساب بيمسح كل حاجة مرتبطة
  const applicantId = nowStaff.id
  await call('POST', '/account/delete', { password: 'correct-horse-battery', confirm: 'احذف حسابي' }, applicant)
  const dbAfter = JSON.parse(await fs.readFile(path.join(dir, 'demo-db.json'), 'utf8'))
  assert.ok(!dbAfter.users.some((u) => u.id === applicantId), 'user row must be gone')
  assert.ok(!dbAfter.otps?.[applicantId], 'otp entry must be gone')
  assert.ok(!(dbAfter.staffApplications ?? []).some((a) => a.userId === applicantId), 'staff application must be gone')
  assert.ok(!Object.values(dbAfter.sessions).some((s) => s.userId === applicantId), 'sessions must be gone')
  await call('GET', '/me', undefined, applicant, 401)
  pass('حذف الحساب بيمسح الأكواد والطلبات والجلسات')

  console.log('\n=== SECURITY CHECK PASSED ===')
  for (const r of results) console.log('✓ ' + r.name)
} catch (err) {
  console.error('\n✗ SECURITY CHECK FAILED:', err.message)
  process.exitCode = 1
} finally {
  await stop()
}
