// سيرفر «لازم» — Express + ملف JSON كقاعدة بيانات.
// كل الـ endpoints بترجع JSON، والفرونت بيتكلم معاه على /api

import express from 'express'
import * as webpushNS from 'web-push'

// web-push حزمة CommonJS، فبناخد الـ default من الـ namespace
const webpush = webpushNS.default ?? webpushNS
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit, ipKeyGenerator } from 'express-rate-limit'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { getDb, saveDb, resetDb, DB_PATH } from './db.js'
import { hashPasswordAsync } from './seed.js'
import { SECTORS, EMERGENCY, REDEEM_OPTIONS, POINTS_TABLE, REPORT_POINTS } from './catalog.js'
import { DEMO_MODE, ECONOMY, isDemoAccount, DEMO_IDENTITIES } from './shared.js'
import { assessCase } from './case-helper.js'
import { getAgency, canWorkReport, agencyList } from './agencies.js'
import { sanitizePhoto, sanitizeAvatar } from './images.js'
import { encryptSecret, decryptSecret } from './secrets.js'
import { validPushEndpoint, validPushKeys, MAX_PUSH_SUBSCRIPTIONS } from './push.js'
import { activeRestriction, nextQualityThreshold, qualityAction } from './report-quality.js'
import { touristCredential, validFixturePhoto } from './tourist-enrollment.js'
import { LANDMARKS, PLACES, EMBASSIES, ORIGINS, LANGUAGES, STAY_PLANS } from './tourist.js'

const app = express()
const PORT = process.env.PORT || 8787

// ---------- حماية عامة ----------

// وضع الديمو مقفول افتراضيًا: تسجيل الدخول التجريبي وإعادة ضبط البيانات
// بيشتغلوا بس لو DEMO_LOGIN=1، ومش بيتفعّلوا على أي سيرفر حقيقي.

app.disable('x-powered-by')
app.use(helmet()) // هيدرات أمان قياسية (CSP، nosniff، frameguard…)

// خلف بروكسي (Nginx/Cloudflare) لازم تفعّل TRUST_PROXY=1 عشان تحديد المعدّل يشوف IP الحقيقي.
// من غيرها req.ip هو عنوان البروكسي، وكل الناس بتتحسب عميل واحد. ممنوع نثق في X-Forwarded-For من غير ده.
app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false)

// ردود الـ API فيها بيانات حساب — ممنوع أي كاش (متصفح، بروكسي، أو قرص)
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  res.set('Pragma', 'no-cache')
  next()
})

// CORS: قايمة أصول محددة من البيئة، ومفيش أصل افتراضيًا (الفرونت بيكلم الـ API من نفس الأصل أو من الـ proxy)
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map((o) => o.trim()).filter(Boolean)
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || ALLOWED_ORIGINS.includes(origin)),
  methods: ['GET', 'POST', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

// مقياس حدود المعدّل — للتشغيل المحلي والاختبارات بس (افتراضي ١ = الحدود الحقيقية)
const LIMIT_SCALE = Math.max(1, Number(process.env.LAZEM_RATE_LIMIT_SCALE || 1) || 1)

// حد لعدد المحاولات: تسجيل الدخول/التسجيل، وأي كتابة
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10 * LIMIT_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.nationalId ?? '').slice(0, 32).trim().toUpperCase()}`,
  message: { error: 'محاولات كتير، جرّب تاني بعد ربع ساعة.' },
})
const accountIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40 * LIMIT_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'محاولات كتير، جرّب تاني بعد ربع ساعة.' },
})
// حد تاني مربوط بالحساب نفسه (مش بالشبكة): محاولات موزّعة على شبكات كتير
// بتقف عند الحساب الواحد. النجاح مش بيتحسب، فمش بيمنع صاحب الحساب من الاستخدام العادي.
const accountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30 * LIMIT_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => 'acct|' + String(req.body?.nationalId ?? '').slice(0, 32).trim().toUpperCase(),
  message: { error: 'محاولات كتير على الحساب ده، جرّب تاني بعد ربع ساعة.' },
})
// سقف عام للـ API كله — بيمنع الغرق حتى على المسارات اللي مفيهاش حد خاص
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240 * LIMIT_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'طلبات كتير في وقت قصير، استنى شوية.' },
})
app.use('/api', apiLimiter)
const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20 * LIMIT_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'طلبات كتير في وقت قصير، استنى شوية.' },
})

// الطلبات العادية صغيرة. المسارات اللي بترفع صورة ليها سقف أكبر بمحدودية،
// وأي مسار تاني أكبر من 256 كيلوبايت بيترفض قبل ما يتقرأ في الذاكرة.
const PHOTO_ROUTES = new Set([
  '/api/reports', '/api/profile', '/api/initiatives', '/api/suggestions', '/api/tourist/identify',
])
const parseJson = express.json({ limit: '256kb' })
const parsePhotoJson = express.json({ limit: '5mb' })
const parseTouristJson = express.json({ limit: '3mb' })
app.use('/api/auth/tourist/signup', accountIpLimiter)
app.use((req, res, next) => {
  const parser = req.path === '/api/auth/tourist/signup'
    ? parseTouristJson
    : PHOTO_ROUTES.has(req.path) ? parsePhotoJson : parseJson
  return parser(req, res, next)
})

const db = getDb()
// إعدادات سرية على السيرفر بس (مفتاح الذكاء الاصطناعي) — مفيش أي مسار بيرجّعه للفرونت
if (!db.config) db.config = { aiKey: null }
// قواعد بيانات قديمة من غير الجداول الجديدة — بنضيفها فاضية بدل ما السيرفر يقع
if (!db.tickets) db.tickets = []
if (!db.staffApplications) db.staffApplications = []
if (!db.schools) db.schools = []
if (!db.meta) db.meta = { seededAt: null }

// ---------- helpers ----------

// البيانات الحساسة بترجع مقنّعة افتراضيًا: الرقم القومي والتليفون مش كاملين في أي رد عادي.
// القيم الكاملة ليها مسار لوحده بيطلب تأكيد كلمة المرور (/api/account/identity).
const maskNationalId = (id) => {
  const value = String(id || '')
  if (value.length < 8) return value
  return value.slice(0, 4) + '•'.repeat(Math.max(4, value.length - 6)) + value.slice(-2)
}
const maskPhone = (phone) => {
  const value = String(phone || '')
  if (value.length < 6) return value
  return `${value.slice(0, 3)}•••••${value.slice(-2)}`
}
const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  username: u.username,
  nationalId: u.touristIdDigest ? '' : maskNationalId(u.nationalId),
  countryCode: u.countryCode ?? null,
  phone: maskPhone(u.phone),
  email: u.email,
  role: u.role,
  sector: u.sector,
  agencyId: u.agencyId ?? null,
  governorate: u.governorate,
  points: u.points,
  station: u.station,
  rank: u.rank,
  school: u.school,
  subject: u.subject,
  class: u.class,
  schoolCode: u.schoolCode,
  country: u.country,
  language: u.language,
  avatar: u.avatar ?? null,
  bio: u.bio ?? '',
  familyCode: u.familyCode ?? null,
  isGuardian: !!u.isGuardian,
  verified: !!u.verified,
  verifiedAt: u.verifiedAt ?? null,
  twoFactor: !!u.twoFactor,
  title: u.title ?? null,
  reportQuality: {
    count: u.qualityWarningCount ?? 0,
    next: nextQualityThreshold(u.qualityWarningCount ?? 0),
    complaintReview: !!u.qualityComplaintReview,
  },
  createdAt: u.createdAt ?? null,
})

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // الجلسة أسبوع

// بنحفظ هاش التوكن مش التوكن نفسه، وكل جلسة ليها وقت انتهاء
const sessionKey = (token) => crypto.createHash('sha256').update(String(token)).digest('hex')

function rejectRestricted(res, restriction) {
  return res.status(403).json({ error: 'حسابك موقوف مؤقتًا بسبب تحذيرات جودة البلاغات.', code: 'REPORT_RESTRICTION', restriction })
}

function auth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  const key = token ? sessionKey(token) : ''
  const session = key ? db.sessions[key] : null

  if (!session || typeof session !== 'object' || session.expiresAt < Date.now()) {
    if (session) { delete db.sessions[key]; saveDb() }
    return res.status(401).json({ error: 'الجلسة انتهت، سجّل دخول تاني.' })
  }
  const user = db.users.find((u) => u.id === session.userId)
  if (!user || (!DEMO_MODE && isDemoAccount(user))) return res.status(401).json({ error: 'الجلسة انتهت، سجّل دخول تاني.' })
  const restriction = activeRestriction(user)
  if (restriction) return rejectRestricted(res, restriction)

  req.user = user
  req.token = token
  req.sessionKey = key

  // لجنة المراقبة بتشوف سجل النقاط بس — أي مسار تاني بيترفض من هنا
  if (user.role === 'committee') {
    const allowed = [
      '/api/me', '/api/bootstrap', '/api/auth/logout', '/api/account/export',
      '/api/committee/points', '/api/notifications/read',
    ]
    if (!allowed.includes(req.baseUrl + req.path)) {
      return res.status(403).json({ error: 'دور لجنة المراقبة مسموح له بس بسجل النقاط.' })
    }
  }

  next()
}

// حارس أدوار بسيط: المسار مسموح لناس معيّنين بس
function requireRole(...roles) {
  return (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'مش مسموح للدور ده.' })
}

// اسم الجهاز من User-Agent — للعرض في شاشة الأجهزة بس
function deviceLabel(req) {
  const ua = String(req?.headers?.['user-agent'] ?? '')
  const type = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobile|Android|iPhone/i.test(ua) ? 'phone' : 'laptop'
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : 'متصفح'
  const os = /iPhone|iPad|iOS/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : ''
  return { name: [browser, os].filter(Boolean).join(' · '), type }
}

const MAX_DEVICES = 10

function newSession(user, req) {
  const token = crypto.randomBytes(32).toString('base64url')
  const key = sessionKey(token)
  // كل جلسة مربوطة بصف جهاز، وتسجيل خروج الجهاز بيبطّل الجلسة نفسها
  const label = deviceLabel(req)
  db.devices.filter((d) => d.userId === user.id).forEach((d) => { d.current = false })
  const device = {
    id: 'd_' + crypto.randomUUID().slice(0, 8),
    userId: user.id,
    name: label.name || 'جهاز',
    type: label.type,
    city: '',
    lastActiveAt: new Date().toISOString(),
    current: true,
    sessionKey: key,
  }
  db.devices.push(device)

  // تنضيف: الأجهزة اللي جلساتها انتهت بتتشال، وباقي الحساب بيفضل بحد أقصى ١٠ أجهزة
  const alive = (d) => !!d.sessionKey && !!db.sessions[d.sessionKey] && db.sessions[d.sessionKey].expiresAt > Date.now()
  db.devices = db.devices.filter((d) => d.userId !== user.id || d.id === device.id || alive(d) || !d.sessionKey)
  const mine = db.devices.filter((d) => d.userId === user.id)
  if (mine.length > MAX_DEVICES) {
    const removable = mine.filter((d) => d.id !== device.id).sort((a, b) => String(a.lastActiveAt).localeCompare(String(b.lastActiveAt)))
    const drop = new Set(removable.slice(0, mine.length - MAX_DEVICES).map((d) => d.id))
    db.devices = db.devices.filter((d) => !drop.has(d.id))
  }

  db.sessions[key] = {
    userId: user.id,
    deviceId: device.id,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  }
  saveDb()
  return token
}

// بطلان جلسة: بنشيل الجلسة والجهاز والاشتراكات المرتبطة بيها
function revokeSession(key) {
  if (!key) return false
  const session = db.sessions[key]
  if (!session) return false
  delete db.sessions[key]
  db.devices = db.devices.filter((d) => d.sessionKey !== key)
  const owner = db.users.find((u) => u.id === session.userId)
  if (owner?.pushSubscriptions) {
    owner.pushSubscriptions = owner.pushSubscriptions.filter((s) => s.sessionKey !== key)
  }
  return true
}

// لو اتبعت id ثابت، الحركة بتتسجل مرة واحدة بس (idempotent) — مهم لفلوس النقاط
function addTransaction(user, title, points, id) {
  if (!user || (id && db.transactions.some((t) => t.id === id))) return null
  if (points > 0 && activeRestriction(user)?.count === 10) return null
  const tx = { id: id || crypto.randomUUID(), userId: user.id, title, points, createdAt: new Date().toISOString() }
  db.transactions.push(tx)
  user.points = Math.max(0, user.points + points)
  return tx
}

// الإشعارات: كل إشعار ليه نوع (category)، ولو المستخدم قافل النوع ده من الإعدادات
// الإشعار مش بيتسجل خالص — يعني المفتاح في الإعدادات بيمنع الإشعار نفسه، مش بيخفيه بس.
// إشعارات الأمان (account) مالهاش مفتاح: مش منطقي تقفل تنبيه إن حد دخل حسابك.
// ---------- Web Push: إشعار على الجهاز والتطبيق مقفول ----------
// مفاتيح VAPID بتتولد أول مرة وبتتحفظ في قاعدة البيانات، ومش بتخرج غير للمتصفح
// عشان يسجّل نفسه. لو حصل أي خطأ في الإرسال بنتجاهله — الإشعار بيفضل في صندوق التطبيق.
function ensureVapid() {
  db.config = db.config || {}
  if (!db.config.vapid) {
    const keys = webpush.generateVAPIDKeys()
    db.config.vapid = { publicKey: keys.publicKey, privateKey: encryptSecret(keys.privateKey) }
    saveDb()
  }
  const privateKey = decryptSecret(db.config.vapid.privateKey)
  if (!privateKey) throw new Error('VAPID private key unavailable')
  webpush.setVapidDetails('mailto:demo@lazem.local', db.config.vapid.publicKey, privateKey)
  return { publicKey: db.config.vapid.publicKey }
}

function pushText(template, vars) {
  let out = template
  if (vars) for (const k of Object.keys(vars)) out = out.split('{' + k + '}').join(String(vars[k]))
  return out
}

async function sendPush(userId, title, body, vars, image) {
  const target = db.users.find((u) => u.id === userId)
  const subs = target?.pushSubscriptions ?? []
  if (!subs.length) return
  const payload = JSON.stringify({
    title: pushText(title, vars),
    body: pushText(body, vars),
    tag: 'lazem-' + userId,
    url: '/notifications',
    image: image || null,
    actionLabel: 'تعلّم كمقروء',
  })
  for (const sub of [...subs]) {
    // العنوان لازم يكون مزود إشعارات معروف، وإلا مش بنعمل أي طلب خارجي
    if (!validPushEndpoint(sub.endpoint) || !validPushKeys(sub.keys)) {
      target.pushSubscriptions = (target.pushSubscriptions ?? []).filter((s) => s.endpoint !== sub.endpoint)
      saveDb()
      continue
    }
    try {
      await webpush.sendNotification(sub, payload, { TTL: 300, timeout: 5000 })
    } catch (err) {
      // الاشتراك مات (المستخدم مسح بيانات المتصفح أو الأبلكيشن) — بنشيله
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        target.pushSubscriptions = (target.pushSubscriptions ?? []).filter((s) => s.endpoint !== sub.endpoint)
        saveDb()
      }
    }
  }
}

function notify(userId, title, body, category = 'reports', vars = null, extra = {}) {
  const target = db.users.find((u) => u.id === userId)
  const prefs = target?.settings?.notifications ?? {}
  if (category !== 'account' && prefs[category] === false) return null
  const item = {
    id: crypto.randomUUID(),
    userId,
    title,
    body,
    category,
    vars, // قيم المتغيّرات في النص — الواجهة بتترجم القالب وبيحطها مكانها
    image: extra.image ?? null,
    ...(extra.reportId ? { reportId: extra.reportId } : {}), // صورة كبيرة تظهر جوه إشعار الموبايل
    read: false,
    createdAt: new Date().toISOString(),
  }
  db.notifications.push(item)
  // push للجهاز (من غير ما نستنى الرد)
  sendPush(userId, title, body, vars, extra.image).catch(() => {})
  return item
}

function reportFor(report, viewer) {
  const owner = db.users.find((u) => u.id === report.userId)
  const isOwner = viewer.id === report.userId
  const isStaff = viewer.role === 'staff'
  // صاحب البلاغ بيشوف بياناته هو. الموظف بيشوف اسمه وتليفونه بس لو صاحب البلاغ
  // فعّل «إظهار اسمي في البلاغات» في الخصوصية؛ غير كده بيظهر «مواطن» من غير تليفون.
  const sharedIdentity = isOwner || (isStaff && owner?.settings?.privacy?.showNameInReports === true)
  const withOwner = { ...report, ownerName: sharedIdentity ? (owner?.name ?? 'مواطن') : 'مواطن' }
  if (sharedIdentity) withOwner.ownerPhone = owner?.phone ?? ''
  if (!isOwner && !isStaff) delete withOwner.quality
  return withOwner
}


// ---------- كشف التكرار ----------
// بلاغات كتير على نفس المكان (نفس القطاع، وقريبين من بعض بالمتر) بتتحسب مشكلة واحدة
// أكبر من بلاغ فردي. العتبة ٥ بلاغات، والمسافة ١٥٠ متر، وخلال آخر ٤٥ يوم.
const CLUSTER_MIN = 5
const CLUSTER_RADIUS_M = 150
const CLUSTER_WINDOW_DAYS = 45

function metersBetween(a, b) {
  if (typeof a.lat !== 'number' || typeof b.lat !== 'number') return Infinity
  const R = 6371000
  const dLat = (b.lat - a.lat) * Math.PI / 180
  const dLng = (b.lng - a.lng) * Math.PI / 180
  const lat1 = a.lat * Math.PI / 180
  const lat2 = b.lat * Math.PI / 180
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// بترجّع مجموعات البلاغات المتقاربة (بس اللي وصلت للعتبة)
function findClusters(reports) {
  const since = Date.now() - CLUSTER_WINDOW_DAYS * 86400000
  const fresh = reports.filter((r) => r.status !== 'rejected' && new Date(r.createdAt).getTime() >= since)
  const used = new Set()
  const clusters = []

  for (const seed of fresh) {
    if (used.has(seed.id)) continue
    const group = fresh.filter((r) => r.id === seed.id || (
      r.sector === seed.sector && (r.agencyId ?? null) === (seed.agencyId ?? null) && !used.has(r.id) && metersBetween(seed, r) <= CLUSTER_RADIUS_M
    ))
    if (group.length >= CLUSTER_MIN) {
      group.forEach((r) => used.add(r.id))
      const open = group.filter((r) => r.status !== 'resolved')
      clusters.push({
        id: 'cl_' + seed.id,
        sector: seed.sector,
        lat: seed.lat,
        lng: seed.lng,
        address: seed.address,
        count: group.length,
        openCount: open.length,
        reportIds: group.map((r) => r.id),
        titles: [...new Set(group.map((r) => r.title))].slice(0, 6),
        firstAt: group.reduce((min, r) => (r.createdAt < min ? r.createdAt : min), group[0].createdAt),
        lastAt: group.reduce((max, r) => (r.createdAt > max ? r.createdAt : max), group[0].createdAt),
        radiusMeters: CLUSTER_RADIUS_M,
      })
    }
  }
  return clusters.sort((a, b) => b.count - a.count)
}

// ---------- المصادقة ----------

app.get('/api/auth/options', (_req, res) => res.json({ demo: DEMO_MODE, touristEnrollment: DEMO_MODE }))

// التسجيل بقى على مرحلتين: الحساب بيتعمل «معلّق» من غير جلسة، وبعد تأكيد رقم الموبايل
// بكود OTP بتتفتح الجلسة. مفيش أي بيانات دولة (رقم قومي) بتاخد صلاحية أو جلسة من غير تأكيد،
// والرد واحد ثابت للجديد والمسجّل — مفيش إشارة تكشف إن رقمًا قوميًا معيّن عنده حساب.
const PASSWORD_MIN = 12

function pendingSignupReply(res, phone) {
  return res.json({
    pending: true,
    phone: maskPhone(phone),
    expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
    maxAttempts: OTP_MAX_ATTEMPTS,
    cooldownSeconds: Math.round(OTP_COOLDOWN_MS / 1000),
    channel: DEMO_MODE ? 'demo-on-screen' : 'sms',
    message: 'لو البيانات دي جديدة، بعتنالك كود تأكيد على رقم الموبايل. الحساب مش هيفتح قبل ما تتأكد من الرقم.',
  })
}

app.post('/api/auth/signup', accountIpLimiter, loginLimiter, accountLimiter, async (req, res, next) => {
  const { nationalId, phone, email, password, username } = req.body || {}
  if (![nationalId, phone, email, password, username].every((value) => typeof value === 'string') ||
      !/^[23]\d{13}$/.test(nationalId) || Object.hasOwn(DEMO_IDENTITIES, nationalId)) {
    return res.status(400).json({ error: 'الرقم القومي غير صحيح أو مخصص لحساب تجريبي.' })
  }
  if (!/^01[0125]\d{8}$/.test(phone)) return res.status(400).json({ error: 'رقم الموبايل غير صحيح.' })
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'الإيميل غير صحيح.' })
  if (password.length < PASSWORD_MIN || password.length > 128) return res.status(400).json({ error: `كلمة المرور من ${PASSWORD_MIN} إلى ١٢٨ حرف.` })
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: 'اسم المستخدم غير صحيح.' })

  try {
    // رقم مسجل بالفعل (حتى لو لسه معلّق): نفس الرد العام، ومن غير أي كود — عشان محدش ياخد حساب حد تاني
    if (db.users.some((u) => u.nationalId === nationalId)) return pendingSignupReply(res, phone)
    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(409).json({ error: 'اسم المستخدم محجوز، جرّب غيره.' })
    }

    const salt = crypto.randomBytes(16).toString('hex')
    const credentials = await hashPasswordAsync(password, salt)
    const user = {
      id: 'u_' + crypto.randomUUID(), name: 'مستخدم لازم', nationalId, phone, email, username,
      role: 'citizen', sector: null, points: 0, governorate: null, ...credentials,
      pendingSignup: true, verified: false, createdAt: new Date().toISOString(),
      ...(DEMO_MODE ? { demoFixture: true } : {}),
    }
    db.users.push(user)
    const issued = issueOtpCode(user.id)
    saveDb()
    res.json({
      pending: true,
      phone: maskPhone(phone),
      expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
      maxAttempts: OTP_MAX_ATTEMPTS,
      cooldownSeconds: Math.round(OTP_COOLDOWN_MS / 1000),
      channel: DEMO_MODE ? 'demo-on-screen' : 'sms',
      demoCode: issued?.demoCode,
      message: 'بعتنالك كود تأكيد على رقم الموبايل. الحساب مش هيفتح قبل ما تتأكد من الرقم.',
    })
  } catch (err) { next(err) }
})

// إعادة إرسال كود التسجيل — نفس الرد العام دايمًا
app.post('/api/auth/signup/resend', accountIpLimiter, (req, res) => {
  const nationalId = String(req.body?.nationalId ?? '').trim()
  const user = db.users.find((u) => u.nationalId === nationalId && u.pendingSignup === true)
  if (!user) return pendingSignupReply(res, '')
  const issued = issueOtpCode(user.id)
  if (issued?.error) return res.status(429).json({ error: issued.error })
  saveDb()
  return res.json({
    pending: true,
    phone: maskPhone(user.phone),
    expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
    maxAttempts: OTP_MAX_ATTEMPTS,
    cooldownSeconds: Math.round(OTP_COOLDOWN_MS / 1000),
    channel: DEMO_MODE ? 'demo-on-screen' : 'sms',
    demoCode: issued.demoCode,
    message: 'بعتنا كود جديد. الحساب مش هيفتح قبل ما تتأكد من الرقم.',
  })
})

// تأكيد كود التسجيل — أول لحظة بيتفتح فيها الحساب
app.post('/api/auth/signup/verify', accountIpLimiter, loginLimiter, async (req, res, next) => {
  const nationalId = String(req.body?.nationalId ?? '').trim()
  const code = String(req.body?.code ?? '').replace(/\s/g, '')
  if (!/^[23]\d{13}$/.test(nationalId)) return res.status(400).json({ error: 'اكتب الرقم القومي تاني.' })
  if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'اكتب الكود ٦ أرقام.' })

  const user = db.users.find((u) => u.nationalId === nationalId && u.pendingSignup === true)
  if (!user) return res.status(400).json({ error: 'مفيش تسجيل مستني تأكيد للرقم ده. اطلب كود جديد.' })

  const result = consumeOtpCode(user.id, code)
  if (!result.ok) return res.status(result.status ?? 400).json({ error: result.error })

  delete user.pendingSignup
  user.verified = true
  user.verifiedAt = new Date().toISOString()
  // الرصيد الترحيبي بيتصرف مرة واحدة بعد التأكيد (مفتاح ثابت يمنع التكرار)
  addTransaction(user, 'رصيد ترحيبي من مبادرة لازم', ECONOMY.welcome, `tx_welcome_${user.id}`)
  notify(user.id, 'أهلاً بيك في لازم', 'حسابك اتأكد برقم موبايلك. ابدأ بأول بلاغ واكسب نقاط.', 'account')
  saveDb()
  try {
    res.json({ token: newSession(user, req), user: publicUser(user) })
  } catch (err) { next(err) }
})

if (DEMO_MODE) app.post('/api/auth/tourist/signup', loginLimiter, async (req, res, next) => {
  const { nationalId, countryCode, password, username } = req.body || {}
  if (req.body?.prototypeAcknowledged !== true) return res.status(400).json({ error: 'أكّد إنك بتستخدم بيانات وصورة تجريبية فقط.' })
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({ error: 'كلمة المرور من ٨ إلى ١٢٨ حرف.' })
  if (typeof username !== 'string' || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: 'اكتب اسم مستخدم صحيح من ٣ إلى ٢٠ حرفًا أو رقمًا.' })
  try {
    const credential = touristCredential(countryCode, nationalId)
    if (!credential) return res.status(400).json({ error: 'اختار رمز بلد أجنبي صحيح، واكتب رقم الهوية التجريبي بحروف إنجليزية أو أرقام (٤–٢٠).' })
    const photo = req.body.passportPhoto
    delete req.body.passportPhoto
    if (!await validFixturePhoto(photo)) return res.status(400).json({ error: 'ارفع صورة تجريبية سليمة بصيغة JPEG أو PNG (حد أقصى ٢ ميجابايت).' })
    const salt = crypto.randomBytes(16).toString('hex')
    const credentials = await hashPasswordAsync(password, salt)
    if (db.users.some((u) => u.touristIdDigest === credential.digest || u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(409).json({ error: 'الهوية التجريبية أو اسم المستخدم مسجّل قبل كده.' })
    }
    const user = {
      id: 'u_' + crypto.randomUUID(), name: username, username, nationalId: '', phone: '', email: '',
      countryCode: credential.countryCode, country: new Intl.DisplayNames('ar', { type: 'region' }).of(credential.countryCode),
      role: 'tourist', sector: null, governorate: null, points: 0, language: 'ar',
      demoFixture: true, touristIdDigest: credential.digest,
      passportFixture: { validated: true, imageRetained: false }, ...credentials,
      createdAt: new Date().toISOString(),
    }
    db.users.push(user)
    addTransaction(user, 'رصيد ترحيبي من مبادرة لازم', ECONOMY.welcome)
    res.json({ token: newSession(user, req), user: publicUser(user) })
  } catch (err) { next(err) }
})

app.post('/api/auth/login', accountIpLimiter, accountLimiter, loginLimiter, async (req, res, next) => {
  const { nationalId, countryCode, password } = req.body || {}
  const fail = () => res.status(401).json({ error: 'رقم الهوية أو كلمة المرور غير صحيحة.' })
  if (typeof nationalId !== 'string' || nationalId.length > 24 || typeof password !== 'string' || password.length > 128) return fail()

  let user
  let credentials
  try {
    if (countryCode !== undefined) {
      const credential = touristCredential(countryCode, nationalId)
      if (credential) user = db.users.find((u) => u.touristIdDigest === credential.digest)
    } else {
      user = db.users.find((u) => u.nationalId === nationalId && !!u.nationalId)
    }
    if (user && !DEMO_MODE && isDemoAccount(user)) user = undefined
    credentials = await hashPasswordAsync(password, user?.salt ?? 'salt-for-unknown-user')
  } catch (err) { return next(err) }
  if (!user) return fail()
  const a = Buffer.from(credentials.hash, 'hex')
  const b = Buffer.from(user.hash, 'hex')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return fail()
  // حساب لسه مستني تأكيد رقم الموبايل: مفيش جلسة قبل التأكيد
  if (user.pendingSignup) {
    return res.status(403).json({
      error: 'حسابك مستني تأكيد رقم الموبايل. اكتب الكود اللي وصلك.',
      pendingVerification: true,
      phone: maskPhone(user.phone),
    })
  }
  const restriction = activeRestriction(user)
  if (restriction) return rejectRestricted(res, restriction)

  // لو المصادقة الثنائية شغالة، لازم كود من تطبيق المصادقة كمان
  if (user.twoFactor) {
    const code = String(req.body?.code ?? '').replace(/\s/g, '')
    if (!code) return res.status(401).json({ error: 'اكتب كود التحقق من تطبيق المصادقة.', twoFactor: true })
    const step = verifyTotp(decryptSecret(user.totpSecret), code, user.totpLastStep ?? 0)
    if (!step) {
      return res.status(401).json({ error: 'كود التحقق غلط أو انتهت مدته.', twoFactor: true })
    }
    // الكود المستخدم ما يتستعملش تاني
    user.totpLastStep = step
  }

  res.json({ token: newSession(user, req), user: publicUser(user) })
})

// دخول تجريبي سريع للجنة التحكيم — بيشتغل بس لو DEMO_LOGIN=1
if (DEMO_MODE) app.post('/api/auth/demo', accountIpLimiter, (req, res) => {
  const asked = req.body?.role
  const role = ['citizen', 'staff', 'police', 'teacher', 'student', 'tourist', 'dev', 'support', 'committee'].includes(asked) ? asked : 'citizen'
  const agencyId = req.body?.agencyId
  if (agencyId != null) {
    const agency = getAgency(agencyId)
    if (role !== 'staff' || !agency) return res.status(400).json({ error: 'الجهة مش موجودة في الدليل.' })
    const id = `demo_agency_${agencyId}`
    let user = db.users.find((u) => u.id === id)
    if (!user) {
      user = {
        id, role: 'staff', sector: agency.sector, agencyId, demoFixture: true,
        name: 'موظف الجهة (تجريبي)', username: id, phone: '', email: '', nationalId: '',
        points: 0, governorate: null, createdAt: new Date().toISOString(),
      }
      db.users.push(user)
    }
    if (!isDemoAccount(user) || user.role !== 'staff' || user.agencyId !== agencyId) {
      return res.status(403).json({ error: 'حساب الجهة التجريبي مش متاح.' })
    }
    const restriction = activeRestriction(user)
    if (restriction) return rejectRestricted(res, restriction)
    return res.json({ token: newSession(user, req), user: publicUser(user) })
  }
  const user = role === 'staff'
    ? db.users.find((u) => u.role === 'staff' && u.sector === 'local' && u.agencyId == null && isDemoAccount(u))
    : role === 'citizen'
      ? db.users.find((u) => u.id === 'u_citizen')
      : db.users.find((u) => u.role === role && isDemoAccount(u) && !u.touristIdDigest)
  if (!user) return res.status(404).json({ error: 'مفيش حساب تجريبي للدور ده.' })
  const restriction = activeRestriction(user)
  if (restriction) return rejectRestricted(res, restriction)
  res.json({ token: newSession(user, req), user: publicUser(user) })
})

app.post('/api/auth/logout', auth, (req, res) => {
  // الخروج بيبطّل الجلسة والجهاز والاشتراك المرتبط بيها — التوكن ما يفضلش صالح
  revokeSession(req.sessionKey)
  saveDb()
  res.json({ ok: true })
})

app.get('/api/me', auth, (req, res) => {
  res.json({ user: publicUser(req.user) })
})

// مستويات الطالب — العتبات ثابتة ومعلنة في التطبيق
const LEVELS = [
  { id: 'beginner', name: 'مبتدئ', min: 0 },
  { id: 'good', name: 'جيد', min: ECONOMY.studentLevels.good },
  { id: 'vgood', name: 'جيد جدًا', min: ECONOMY.studentLevels.vgood },
  { id: 'excellent', name: 'متفوق', min: ECONOMY.studentLevels.excellent },
]

function levelFor(points) {
  let index = 0
  LEVELS.forEach((l, i) => { if (points >= l.min) index = i })
  const current = LEVELS[index]
  const next = LEVELS[index + 1] ?? null
  return {
    name: current.name,
    index,
    steps: LEVELS.map((l) => l.name),
    next: next ? next.name : null,
    toNext: next ? Math.max(0, next.min - points) : 0,
  }
}

// ---------- البيانات الأساسية ----------

app.get('/api/bootstrap', auth, (req, res) => {
  const me = req.user

  // لجنة المراقبة: مفيش بلاغات ولا نقاط شخصية — سجل النقاط بس
  if (me.role === 'committee') {
    return res.json({
      user: publicUser(me), sectors: [], emergency: [], redeemOptions: [],
      reports: [], transactions: [], notifications: [],
    })
  }
  const reports = db.reports
    .filter((r) => r.userId === me.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => reportFor(r, me))
  const transactions = db.transactions
    .filter((t) => t.userId === me.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const notifications = db.notifications
    .filter((n) => n.userId === me.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  res.json({
    user: publicUser(me),
    sectors: SECTORS,
    emergency: EMERGENCY,
    redeemOptions: REDEEM_OPTIONS,
    reports,
    transactions,
    notifications,
  })
})

// ---------- البلاغات ----------

app.post('/api/reports', writeLimiter, auth, async (req, res, next) => {
  const { agencyId, category, severity, title, description, address, lat, lng, photo, helperAnswers } = req.body || {}
  const agency = agencyId === undefined ? null : getAgency(agencyId)
  if (agencyId !== undefined && !agency) return res.status(400).json({ error: 'الجهة مش موجودة في الدليل.' })
  if (agency && !DEMO_MODE) return res.status(403).json({ error: 'البلاغات للجهات متاحة في النسخة التجريبية فقط.' })
  const sector = agency ? agency.sector : req.body?.sector
  if (!agency && !SECTORS.some((s) => s.id === sector)) return res.status(400).json({ error: 'اختار القطاع المسؤول.' })
  if (typeof title !== 'string' || title.trim().length < 5 || title.length > 70) return res.status(400).json({ error: 'اكتب عنوان واضح للبلاغ (5 حروف على الأقل).' })
  if (typeof category !== 'string' || !category || category.length > 40) return res.status(400).json({ error: 'اختار نوع المشكلة.' })
  if (agency && category !== 'other' && !agency.services.includes(category)) return res.status(400).json({ error: 'نوع المشكلة مش تابع للجهة دي.' })
  if (!['low', 'mid', 'high'].includes(severity)) return res.status(400).json({ error: 'اختار درجة الخطر.' })
  if (typeof address !== 'string' || !address.trim()) return res.status(400).json({ error: 'الموقع مطلوب، جرّب تحديث الموقع.' })

  // نص التفاصيل والعنوان محدودين، والصورة لازم تكون صورة مصغّرة معقولة
  if (String(address).length > 160) return res.status(400).json({ error: 'العنوان طويل جدًا.' })
  if (description != null && (typeof description !== 'string' || description.length > 600)) return res.status(400).json({ error: 'التفاصيل 600 حرف كحد أقصى.' })
  if (lat !== null && lat !== undefined) {
    const nLat = Number(lat); const nLng = Number(lng)
    const insideEgypt = Number.isFinite(nLat) && Number.isFinite(nLng) &&
      nLat >= 22 && nLat <= 31.7 && nLng >= 24.7 && nLng <= 36.9
    if (!insideEgypt) return res.status(400).json({ error: 'الموقع لازم يكون جوه مصر.' })
  }
  // الصورة بتتفك وتتعاد كتابتها على السيرفر (EXIF بيتشال والأبعاد بتتحدد)
  let cleanPhoto = null
  if (photo) {
    const clean = await sanitizePhoto(photo)
    if (!clean.ok) return res.status(400).json({ error: 'الصورة مش مقبولة. جرّب صورة JPEG أو PNG أصغر.' })
    cleanPhoto = clean.dataUrl
  }

  const assessment = helperAnswers == null ? null : assessCase(agency ? 'agency' : sector, severity, helperAnswers)
  if (helperAnswers != null && !assessment) return res.status(400).json({ error: 'كمّل أسئلة مساعد الحالة أو امسح الإجابات وجرّب تاني.' })
  const seq = db.meta.nextReportNumber ?? (300 + db.reports.length)
  db.meta.nextReportNumber = seq + 1
  const report = {
    id: 'r_' + crypto.randomUUID().slice(0, 8),
    code: `LZM-2026-0${seq}`,
    userId: req.user.id,
    sector,
    ...(agency ? { agencyId } : {}),
    category,
    severity,
    title: title.trim(),
    description: (description || '').trim(),
    address,
    lat: lat == null ? null : Number(lat),
    lng: lat == null ? null : Number(lng),
    photo: cleanPhoto,
    status: 'review',
    // النقاط بتتحسب من شدة البلاغ على جدول ثابت
    points: assessment?.points ?? REPORT_POINTS[severity],
    ...(assessment ? { caseHelper: { verdict: assessment.verdict, steps: assessment.steps, answers: helperAnswers.map((item) => item.id === 'other' ? { id: 'other', text: item.text.trim() } : { id: item.id }) } } : {}),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    timeline: [{ status: 'review', at: new Date().toISOString(), note: agency ? `تم استلام البلاغ في طابور ${agency.name}` : 'تم استلام البلاغ' }],
  }
  db.reports.push(report)

  const sectorName = agency?.name ?? SECTORS.find((s) => s.id === sector)?.name
  notify(req.user.id, 'بلاغك وصل', 'بلاغ «{0}» وصل لجهة {1}. هتاخد {2} نقطة لما يتحل.', 'reports', { 0: report.title, 1: sectorName, 2: report.points })
  saveDb()

  res.json({ report: reportFor(report, req.user) })
})

// طابور الموظف: بلاغات القطاع بتاعه
app.get('/api/staff/reports', auth, (req, res) => {
  if (req.user.role !== 'staff') return res.status(403).json({ error: 'الصفحة دي للموظفين الحكوميين بس.' })
  const mine = db.reports.filter((r) => canWorkReport(req.user, r))
  const clusters = findClusters(mine)
  // كل بلاغ بيعرف هو جزء من مجموعة كام بلاغ
  const clusterOf = new Map()
  for (const c of clusters) for (const id of c.reportIds) clusterOf.set(id, { id: c.id, count: c.count })

  const reports = mine
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ ...reportFor(r, req.user), cluster: clusterOf.get(r.id) ?? null }))
  res.json({ reports, clusters, sector: req.user.sector, clusterMin: CLUSTER_MIN })
})

// الموظف بيغيّر حالة البلاغ — والحل بيدّي النقاط لصاحب البلاغ
app.patch('/api/reports/:id', auth, (req, res) => {
  if (req.user.role !== 'staff') return res.status(403).json({ error: 'الإجراء ده للموظفين بس.' })
  const report = db.reports.find((r) => r.id === req.params.id)
  if (!report) return res.status(404).json({ error: 'البلاغ غير موجود.' })
  if (!canWorkReport(req.user, report)) return res.status(403).json({ error: 'البلاغ ده مش في طابورك.' })

  const { action, reason } = req.body || {}
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : ''
  if (note.length > 500) return res.status(400).json({ error: 'اكتب ملاحظة أقصر (٥٠٠ حرف بحد أقصى).' })
  if (report.status === 'resolved' || report.status === 'rejected') return res.status(409).json({ error: 'البلاغ اتقفل قبل كده.' })
  const at = new Date().toISOString()
  let pointsAwarded = 0

  if (action === 'accept') {
    if (report.status !== 'review') return res.status(409).json({ error: 'البلاغ بالفعل جاري معالجته.' })
    report.status = 'processing'
    report.timeline.push({ status: 'processing', at, note: note || `تم استلام البلاغ من ${req.user.name}` })
    notify(report.userId, 'بلاغك جاري معالجته', 'فريق {0} بدأ شغل على «{1}».', 'reports', { 0: getAgency(report.agencyId)?.name ?? SECTORS.find((s) => s.id === report.sector)?.name, 1: report.title }, { image: report.photo })
  } else if (action === 'resolve') {
    report.status = 'resolved'
    report.timeline.push({ status: 'resolved', at, note: note || 'تم حل البلاغ في الموقع' })
    const owner = db.users.find((u) => u.id === report.userId)
    pointsAwarded = addTransaction(owner, `بلاغ تم حله — ${report.title}`, report.points, `tx_${report.id}`)?.points ?? 0
    report.pointsAwarded = pointsAwarded
    notify(report.userId, 'بلاغك اتحل', '«{0}» اتحل. اتضافتلك {1} نقطة في المحفظة.', 'reports', { 0: report.title, 1: pointsAwarded }, { image: report.photo })
  } else if (action === 'mark_quality') {
    const owner = db.users.find((u) => u.id === report.userId)
    if (!owner) return res.status(409).json({ error: 'حساب صاحب البلاغ مش موجود.' })
    if (activeRestriction(owner)) return res.status(409).json({ error: 'حساب صاحب البلاغ موقوف بالفعل. سجّل علامة جديدة بعد انتهاء الإيقاف.' })
    if (reason === 'self_service' && report.caseHelper?.verdict === 'official') {
      return res.status(409).json({ error: 'مساعد الحالة أعفى المواطن من التعامل بنفسه في البلاغ ده.' })
    }
    if (note.length < 10) return res.status(400).json({ error: 'اكتب خطوة واضحة للمواطن، ١٠ حروف على الأقل.' })
    const mark = qualityAction(owner, reason, note)
    if (!mark) return res.status(400).json({ error: 'اختار سبب من أسباب جودة البلاغ.' })
    owner.qualityWarningCount = mark.count
    if (mark.deducted > 0) {
      const amount = new Intl.NumberFormat('ar-EG').format(mark.deducted)
      addTransaction(owner, `خصم ${amount} نقطة: ${mark.label}، تحذير ${new Intl.NumberFormat('ar-EG').format(mark.count)}`, -mark.deducted, `tx_quality_${report.id}`)
    }
    if (mark.until) owner.reportRestriction = { ...mark, reportCode: report.code }
    if (mark.complaintReview) owner.qualityComplaintReview = { status: 'pending_human_review', reportId: report.id, at }
    report.quality = mark
    report.status = 'rejected'
    report.timeline.push({ status: 'rejected', at, note: `${mark.title}: ${mark.label}` })
    notify(report.userId, mark.title, 'راجع تفاصيل التحذير وخطوات التصحيح في بلاغ «{0}».', 'account', { 0: report.title }, { reportId: report.id })
  } else if (action === 'reject') {
    report.status = 'rejected'
    report.timeline.push({ status: 'rejected', at, note: note || 'البلاغ مرفوض لعدم دقة البيانات' })
    notify(report.userId, 'بلاغك اترفض', '«{0}»: {1}', 'reports', { 0: report.title, 1: note || 'البيانات مش كفاية لتأكيد البلاغ.' })
  } else {
    return res.status(400).json({ error: 'إجراء غير معروف.' })
  }

  report.updatedAt = at
  saveDb()
  res.json({ report: reportFor(report, req.user), pointsAwarded })
})

// حل مجموعة بلاغات كبلاغ واحد: النقاط بتتحول مرة واحدة بس (أول بلاغ)،
// والباقي بيتقفل «مكرر ضمن مجموعة» من غير نقاط — عشان مشكلة واحدة متدفعش خمس مرات.
app.post('/api/staff/clusters/resolve', auth, (req, res) => {
  if (req.user.role !== 'staff') return res.status(403).json({ error: 'الإجراء ده للموظفين بس.' })
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : []
  if (!ids.length) return res.status(400).json({ error: 'مفيش بلاغات في المجموعة.' })

  const sectorReports = db.reports.filter((r) => canWorkReport(req.user, r))
  const requested = new Set(ids)
  const cluster = findClusters(sectorReports).find((c) => requested.size === c.reportIds.length && c.reportIds.every((id) => requested.has(id)))
  if (!cluster) return res.status(409).json({ error: 'المجموعة اتغيّرت. حدّث طابور البلاغات وجرّب تاني.' })
  const reports = sectorReports.filter((report) => requested.has(report.id))

  const at = new Date().toISOString()
  const note = String(req.body?.note || '').trim()
  let awarded = 0
  let resolved = 0
  let first = null

  for (const report of reports) {
    if (report.status === 'resolved' || report.status === 'rejected') continue
    report.status = 'resolved'
    report.updatedAt = at
    if (!first) {
      first = report
      report.timeline.push({ status: 'resolved', at, note: note || `المشكلة اتحلت كمجموعة ${reports.length} بلاغ على نفس المكان` })
      const owner = db.users.find((u) => u.id === report.userId)
      awarded = addTransaction(owner, `بلاغ تم حله — ${report.title}`, report.points, `tx_${report.id}`)?.points ?? 0
      report.pointsAwarded = awarded
      notify(report.userId, 'بلاغك اتحل', '«{0}» اتحل. اتضافتلك {1} نقطة في المحفظة.', 'reports', { 0: report.title, 1: awarded }, { image: report.photo })
    } else {
      report.duplicate = true
      report.pointsAwarded = 0
      report.timeline.push({ status: 'resolved', at, note: 'مكرر ضمن مجموعة على نفس المكان — اتقفل مع البلاغ الأساسي' })
      notify(report.userId, 'بلاغك اتقفل كمكرر', '«{0}» اتحل مع مجموعة بلاغات على نفس المكان.', 'reports', { 0: report.title })
    }
    resolved += 1
  }

  saveDb()
  res.json({ resolved, awarded, total: reports.length })
})

// ---------- إحصائيات المنطقة للمواطن ----------
// أرقام حقيقية من نفس قاعدة البيانات: بلاغات محافظتك اللي اتحلت الشهر ده،
// ومكانتك كمواطن (شارة حسب عدد بلاغاتك واللي اتحل منها).
const CITIZEN_BADGES = [
  { id: 'starter', name: 'مواطن مشارك', need: 1 },
  { id: 'active', name: 'مواطن نشيط', need: 5 },
  { id: 'impact', name: 'مواطن مؤثر', need: 12 },
  { id: 'partner', name: 'شريك الحي', need: 25 },
]

function resolvedAt(report) {
  const done = (report.timeline ?? []).filter((t) => t.status === 'resolved').pop()
  return new Date(done?.at ?? report.updatedAt ?? report.createdAt)
}

app.get('/api/area-stats', auth, (req, res) => {
  const me = req.user
  const governorate = me.governorate || 'الجيزة'
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  // «منطقتك» = محافظتك: بنجمع بلاغات كل المستخدمين اللي في نفس المحافظة
  const neighbors = new Set(db.users.filter((u) => (u.governorate || 'الجيزة') === governorate).map((u) => u.id))
  const areaReports = db.reports.filter((r) => neighbors.has(r.userId))
  const resolvedThisMonth = areaReports.filter((r) => r.status === 'resolved' && resolvedAt(r) >= monthStart).length
  const openInArea = areaReports.filter((r) => r.status === 'review' || r.status === 'processing').length

  const mine = db.reports.filter((r) => r.userId === me.id)
  const myResolved = mine.filter((r) => r.status === 'resolved').length
  const score = mine.length + myResolved // البلاغ المحلول بيحسب مرتين — بيشجّع على المتابعة

  let badge = null
  for (const b of CITIZEN_BADGES) if (score >= b.need) badge = b
  const next = CITIZEN_BADGES.find((b) => b.need > score) ?? null
  const from = badge?.need ?? 0

  res.json({
    governorate,
    month: monthStart.toISOString(),
    resolvedThisMonth,
    openInArea,
    areaReports: areaReports.length,
    myReports: mine.length,
    myResolved,
    badge,
    next,
    progress: next ? Math.min(1, (score - from) / (next.need - from)) : 1,
    score,
  })
})

// ---------- لوحات الأدوار ----------

// بيرجّع بيانات اللوحة حسب دور المستخدم
app.get('/api/dashboard', auth, (req, res) => {
  const user = req.user
  const base = { role: user.role, name: user.name, sector: user.sector }

  if (user.role === 'police') {
    // الشرطي بيشوف بلاغات وطلبات وحدته هو بس — مش كل الوحدات
    const mine = (x) => !!user.station && x.station === user.station
    const unitReports = db.securityReports.filter(mine)
    const unitAssistance = db.assistance.filter(mine)
    const open = unitReports.filter((r) => r.status === 'open')
    return res.json({
      ...base,
      station: user.station,
      rank: user.rank,
      stats: {
        open: open.length,
        assistance: unitAssistance.filter((a) => a.status === 'pending').length,
        alerts: open.filter((r) => r.level === 'عالي').length,
        resolvedToday: unitReports.filter((r) => r.status === 'resolved').length,
      },
      reports: unitReports.slice().sort((a, b) => b.at.localeCompare(a.at)),
      assistance: unitAssistance,
    })
  }

  if (user.role === 'teacher') {
    // المدرس بيشوف فصوله هو بس، ومينفعش يعتمد نقاط فصل تاني
    const myClasses = db.classes.filter((c) => c.teacherId === user.id)
    const pending = myClasses.flatMap((c) => c.roster).filter((s) => s.pending > 0)
    return res.json({
      ...base,
      school: user.school,
      subject: user.subject,
      teacherCode: user.teacherCode ?? null,
      stats: { classes: myClasses.length, students: myClasses.reduce((n, c) => n + c.students, 0), pending: pending.length },
      // كل طالب في الفصل بيظهر بكوده ومستواه
      classes: myClasses.map((c) => ({
        ...c,
        roster: c.roster.map((st) => ({ ...st, level: levelFor(st.points).name })),
      })),
    })
  }

  if (user.role === 'student') {
    const mine = db.reports.filter((r) => r.userId === user.id)
    const dayMs = 24 * 60 * 60 * 1000
    // نقاط آخر ٧ أيام يوم بيوم
    const week = Array.from({ length: 7 }, (_, i) => {
      const start = new Date(Date.now() - (6 - i) * dayMs)
      start.setHours(0, 0, 0, 0)
      const end = new Date(start.getTime() + dayMs)
      const earned = db.transactions
        .filter((t) => t.userId === user.id && t.points > 0)
        .filter((t) => {
          const at = new Date(t.createdAt)
          return at >= start && at < end
        })
        .reduce((n, t) => n + t.points, 0)
      return { day: start.toISOString(), points: earned }
    })
    const lastApproval = db.transactions
      .filter((t) => t.userId === user.id && t.points > 0)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    return res.json({
      ...base,
      school: user.school,
      class: user.class,
      schoolCode: user.schoolCode,
      studentCode: user.studentCode ?? null,
      level: levelFor(user.points),
      points: user.points,
      stats: {
        points: user.points,
        reports: mine.length,
        rank: user.rank ?? 3,
        prevRank: user.prevRank ?? 3,
        weekPoints: week.reduce((n, d) => n + d.points, 0),
      },
      week,
      lastApproval,
      announcement: (db.announcements || [])[0] ?? null,
      reports: mine.map((r) => reportFor(r, user)),
    })
  }

  if (user.role === 'tourist') {
    return res.json({
      ...base,
      country: user.country,
      language: user.language || 'ar',
      places: db.places,
      embassy: user.countryCode ? (() => {
        const embassy = EMBASSIES[user.countryCode]
        return embassy ? { name: embassy.name.ar, address: embassy.address.ar, phone: embassy.phone, hours: embassy.hours.ar } : null
      })() : db.embassy,
    })
  }

  // الموظف الحكومي: نفس طابور البلاغات
  if (user.role !== 'staff') return res.json(base)
  const reports = db.reports
    .filter((r) => canWorkReport(user, r))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => reportFor(r, user))
  return res.json({
    ...base,
    sector: user.sector,
    stats: {
      total: reports.length,
      review: reports.filter((r) => r.status === 'review').length,
      processing: reports.filter((r) => r.status === 'processing').length,
      resolved: reports.filter((r) => r.status === 'resolved').length,
    },
    reports,
  })
})

// إجراءات اللوحات: اعتماد نقاط طالب، أو الموافقة على طلب مساعدة
app.post('/api/dashboard/action', auth, (req, res) => {
  const { kind, id } = req.body || {}
  const user = req.user

  if (kind === 'approve-points' && user.role === 'teacher') {
    // نقاط الفصول اللي المدرس مسؤول عنها بس
    for (const c of db.classes.filter((cls) => cls.teacherId === user.id)) {
      const st = c.roster.find((x) => x.id === id)
      if (st) {
        if (st.pending <= 0) return res.status(400).json({ error: 'مفيش نقاط محتاجة اعتماد للطالب ده.' })
        // كود الطالب في الكشف هو كود الطالب نفسه (ST-…) مش كود المدرسة
        const student = db.users.find((u) => u.studentCode === st.code)
        const amount = st.pending
        st.pending = 0
        st.points += amount
        if (student) addTransaction(student, 'نقاط تفوق اعتمدها ' + user.name, amount)
        saveDb()
        return res.json({ ok: true, student: st, awarded: amount })
      }
    }
    return res.status(404).json({ error: 'الطالب مش موجود في فصولك.' })
  }

  if (kind === 'approve-assistance' && user.role === 'police') {
    const a = db.assistance.find((x) => x.id === id)
    if (!a) return res.status(404).json({ error: 'الطلب مش موجود.' })
    if (!user.station || a.station !== user.station) return res.status(403).json({ error: 'الطلب ده مش في وحدة عملك.' })
    if (a.status !== 'pending') return res.status(400).json({ error: 'الطلب ده اتقفل خلاص.' })
    a.status = 'approved'
    a.approvedAt = new Date().toISOString()
    notify(a.requestId === 'r_201' ? 'u_sara' : 'u_citizen', 'طلب المساعدة اتوافق عليه', '{0} وافق على طلبك، ووحدة {1} هتتواصل معاك.', 'family', { 0: user.name, 1: user.station })
    saveDb()
    return res.json({ ok: true, assistance: a })
  }

  if (kind === 'close-report' && user.role === 'police') {
    const r = db.securityReports.find((x) => x.id === id)
    if (!r) return res.status(404).json({ error: 'البلاغ الأمني مش موجود.' })
    if (!user.station || r.station !== user.station) return res.status(403).json({ error: 'البلاغ ده مش في وحدة عملك.' })
    r.status = 'resolved'
    r.resolvedAt = new Date().toISOString()
    saveDb()
    return res.json({ ok: true, report: r })
  }

  if (kind === 'language' && user.role === 'tourist') {
    user.language = req.body?.language === 'en' ? 'en' : 'ar'
    saveDb()
    return res.json({ ok: true, language: user.language })
  }

  res.status(400).json({ error: 'الإجراء ده مش متاح لدورك.' })
})


// ---------- الملف الشخصي ----------

// صور جاهزة يختار منها المستخدم لو مش عايز يرفع صورة
const AVATARS = ['/avatars/a1.svg', '/avatars/a2.svg', '/avatars/a3.svg', '/avatars/a4.svg', '/avatars/a5.svg', '/avatars/a6.svg']
const BIO_MAX = 160

app.get('/api/profile', auth, (req, res) => {
  res.json({ user: publicUser(req.user), avatars: AVATARS, bioMax: BIO_MAX })
})

// تعديل الصورة أو النبذة — بيتحفظ في db.json فبيفضل بعد إعادة التشغيل
app.patch('/api/profile', auth, async (req, res) => {
  const { name, bio, avatar } = req.body || {}
  const u = req.user

  if (name !== undefined) {
    const clean = String(name).trim()
    if (clean.length < 3 || clean.length > 40) return res.status(400).json({ error: 'الاسم لازم يكون من 3 لـ 40 حرف.' })
    u.name = clean
  }

  if (bio !== undefined) {
    const clean = String(bio).trim()
    if ([...clean].length > BIO_MAX) return res.status(400).json({ error: `النبذة ${BIO_MAX} حرف كحد أقصى.` })
    u.bio = clean
  }

  if (avatar !== undefined) {
    const value = String(avatar || '')
    const isPreset = AVATARS.includes(value)
    if (value && !isPreset) {
      const clean = await sanitizeAvatar(value)
      if (!clean.ok) return res.status(400).json({ error: 'الصورة مش مقبولة. جرّب صورة JPEG أو PNG أصغر.' })
      u.avatar = clean.dataUrl
    } else {
      u.avatar = value || null
    }
  }

  saveDb()
  res.json({ user: publicUser(u), message: 'تم حفظ التغييرات' })
})

// ---------- العيلة ----------

const RELATIONS = ['أب', 'أم', 'ابن', 'بنت', 'أخ', 'أخت', 'جد', 'جدة', 'قريب']
// أماكن مبدئية بسيطة لأعضاء العيلة اللي بيتضافوا في الديمو (كلها جوه القاهرة والجيزة)
const SPOTS = [
  { lat: 30.0502, lng: 31.2411, area: 'وسط البلد، القاهرة' },
  { lat: 30.0301, lng: 31.2100, area: 'الدقي، الجيزة' },
  { lat: 30.0626, lng: 31.2497, area: 'الزمالك، القاهرة' },
  { lat: 30.0131, lng: 31.2089, area: 'الجيزة' },
]

// بيانات العضو: التليفون والموقع بيظهروا بس بعد ما يوافق على الربط
function memberView(m) {
  const accepted = m.status === 'accepted'
  return {
    id: m.id,
    name: m.name,
    relation: m.relation,
    phone: accepted ? m.phone : '',
    status: m.status,
    requestedBy: m.requestedBy,
    avatar: m.avatar,
    lat: accepted ? m.lat : null,
    lng: accepted ? m.lng : null,
    area: accepted ? m.area : '',
    lastSeenAt: accepted ? m.lastSeenAt : null,
    memberUserId: accepted ? (m.memberUserId ?? null) : null,
    createdAt: m.createdAt,
  }
}

app.get('/api/family', auth, (req, res) => {
  const me = req.user
  // السجل المخفي هو طلب بعته انت ولسه مستني موافقة — مش بيظهر في قايمتك
  // لحد ما الطرف التاني يوافق (عشان البحث برقم الموبايل ما يكشفش مين مسجل)
  const links = db.family.filter((m) => m.ownerId === me.id && (!m.hidden || m.status === 'accepted'))
  const members = links
    .slice()
    .sort((a, b) => (a.status === b.status ? a.createdAt.localeCompare(b.createdAt) : a.status === 'accepted' ? -1 : 1))
    .map(memberView)

  // ولي الأمر بيشوف درجات أولاده اللي في المدرسة
  const children = me.isGuardian
    ? links
        .filter((m) => m.memberUserId && ['ابن', 'بنت'].includes(m.relation))
        .map((m) => {
          const student = db.users.find((u) => u.id === m.memberUserId)
          const rows = db.grades.filter((g) => g.studentId === m.memberUserId)
          return {
            memberId: m.id,
            name: m.name,
            avatar: m.avatar,
            school: student?.school ?? '',
            className: student?.class ?? '',
            term: rows[0]?.term ?? '',
            // تاريخ اعتماد الدرجات (آخر رصد من المدرسة)
            endorsedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
            grades: rows,
          }
        })
    : []

  res.json({
    me: {
      name: me.name,
      avatar: me.avatar ?? null,
      familyCode: me.familyCode,
      isGuardian: !!me.isGuardian,
      lat: 30.0444,
      lng: 31.2357,
      area: 'وسط القاهرة',
    },
    members,
    children,
    relations: RELATIONS,
  })
})

// ربط عضو جديد: بكود العيلة أو برقم موبايل. الاتنين بيعملوا طلب معلّق،
// والربط ما بيتمش غير لما الطرف التاني يوافق — والموافقة بتفتح السجل عند الاتنين.
const FAMILY_MAX = 20
const FAMILY_PENDING_REPLY = 'لو الرقم ده مسجل في لازم، صاحبه هيوصله طلب الربط ويوافق عليه.'

function familyRecord(owner, target, relation, requestedBy) {
  const spot = SPOTS[db.family.filter((m) => m.ownerId === owner.id).length % SPOTS.length]
  return {
    id: 'fam_' + crypto.randomUUID().slice(0, 8),
    ownerId: owner.id,
    memberUserId: target.id,
    name: target.name,
    relation,
    phone: target.phone,
    status: 'pending',
    requestedBy,
    hidden: requestedBy === 'me',
    avatar: target.avatar ?? null,
    lat: spot.lat,
    lng: spot.lng,
    area: spot.area,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  }
}

app.post('/api/family/link', writeLimiter, auth, (req, res) => {
  const me = req.user
  const { method, value, relation } = req.body || {}
  const cleanValue = String(value || '').trim()
  if (!RELATIONS.includes(relation)) return res.status(400).json({ error: 'اختار صلة القرابة.' })

  const links = db.family.filter((m) => m.ownerId === me.id)
  if (links.filter((m) => m.status === 'accepted').length >= FAMILY_MAX) {
    return res.status(400).json({ error: 'وصلت للحد الأقصى لأعضاء العيلة.' })
  }
  let target = null

  if (method === 'code') {
    if (!cleanValue) return res.status(400).json({ error: 'اكتب كود العيلة.' })
    if (cleanValue.toUpperCase() === String(me.familyCode).toUpperCase()) {
      return res.status(400).json({ error: 'ده كودك انت، ابعت الكود لعضو عيلتك وهو اللي يستخدمه.' })
    }
    target = db.users.find((u) => String(u.familyCode).toUpperCase() === cleanValue.toUpperCase())
    if (!target) return res.status(404).json({ error: 'مفيش حساب بالكود ده. راجع الكود مع صاحبك.' })
    if (links.some((m) => m.memberUserId === target.id)) return res.status(409).json({ error: 'العضو ده مربوط بعيلتك بالفعل.' })
  } else if (method === 'phone') {
    if (!/^01[0125]\d{8}$/.test(cleanValue)) return res.status(400).json({ error: 'رقم الموبايل غير صحيح.' })
    if (cleanValue === me.phone) return res.status(400).json({ error: 'ده رقمك انت.' })
    target = db.users.find((u) => u.phone === cleanValue)
    if (target && links.some((m) => m.memberUserId === target.id)) return res.status(409).json({ error: 'العضو ده مربوط بعيلتك بالفعل.' })
    // رد واحد ثابت سواء الرقم مسجل أو لأ — مفيش كشف لعضوية الأرقام
    if (!target) return res.json({ pending: true, message: FAMILY_PENDING_REPLY })
  } else {
    return res.status(400).json({ error: 'اختار طريقة الربط.' })
  }

  const outgoing = familyRecord(me, target, relation, 'me')
  const incoming = familyRecord(target, me, 'قريب', 'them')
  incoming.id = 'fam_' + crypto.randomUUID().slice(0, 8)
  incoming.hidden = false
  db.family.push(outgoing, incoming)

  notify(target.id, 'طلب ربط عيلة', '{0} بيطلب يربطك بعيلته على لازم. افتح «عيلتي» ووافق.', 'family', { 0: me.name })
  saveDb()

  if (method === 'phone') return res.json({ pending: true, message: FAMILY_PENDING_REPLY })
  res.json({
    member: memberView(outgoing),
    message: 'بعتنا طلب ربط، مستنيين موافقة الطرف التاني.',
  })
})

// قبول أو رفض طلب جاي من الطرف التاني
app.post('/api/family/:id/respond', auth, (req, res) => {
  const me = req.user
  const member = db.family.find((m) => m.id === req.params.id && m.ownerId === me.id)
  if (!member) return res.status(404).json({ error: 'العضو مش موجود في عيلتك.' })
  if (member.requestedBy !== 'them') return res.status(400).json({ error: 'الطلب ده انت اللي بعته.' })

  const counterpart = member.memberUserId
    ? db.family.find((m) => m.ownerId === member.memberUserId && m.memberUserId === me.id && m.status === 'pending')
    : null

  if (req.body?.action === 'decline') {
    // الرفض بيشيل الطلب من الطرفين
    db.family = db.family.filter((m) => m.id !== member.id && (!counterpart || m.id !== counterpart.id))
    saveDb()
    return res.json({ removed: true, message: 'الطلب اترفض واتشال.' })
  }

  const now = new Date().toISOString()
  member.status = 'accepted'
  member.hidden = false
  member.acceptedAt = now
  // الموافقة بتفتح السجل عند الاتنين (مش عند اللي وافق بس)
  if (counterpart) {
    counterpart.status = 'accepted'
    counterpart.hidden = false
    counterpart.acceptedAt = now
  } else if (member.memberUserId) {
    const back = familyRecord({ id: member.memberUserId }, me, 'قريب', 'them')
    back.status = 'accepted'
    back.hidden = false
    back.acceptedAt = now
    db.family.push(back)
  }
  saveDb()
  res.json({ member: memberView(member), message: 'العضو بقى في عيلتك، وهو كمان بقى شايفك.' })
})

// شيل عضو من العيلة (أو إلغاء طلب معلّق) — بيتشال من الطرفين
app.post('/api/family/:id/remove', auth, (req, res) => {
  const member = db.family.find((m) => m.id === req.params.id && m.ownerId === req.user.id)
  if (!member) return res.status(404).json({ error: 'العضو مش موجود في عيلتك.' })
  db.family = db.family.filter((m) => m.id !== member.id && !(
    member.memberUserId && m.ownerId === member.memberUserId && m.memberUserId === req.user.id
  ))
  saveDb()
  res.json({ removed: true })
})


// ---------- كود الطالب / المعلم: بحث المواطن ----------
// المواطن بيدخل كود الطالب أو المعلم، ويشوف المدرسة والمستوى وإعلانات المدرسة.
// الرد مقصود إنه محدود: مفيش رقم قومي ولا تليفون ولا عنوان — اسم مختصر للتحقق بس.
const schoolLookupLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20 * LIMIT_SCALE,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => 'school|' + (req.user?.id ?? ipKeyGenerator(req.ip)),
  message: { error: 'بحث كتير في وقت قصير، استنى دقيقة وجرّب تاني.' },
})

const shortName = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return ''
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[1].slice(0, 1)}.`
}

function schoolView(school) {
  if (!school) return null
  return { code: school.code, name: school.name, stage: school.stage, governorate: school.governorate, area: school.area }
}

function schoolNotices(schoolName) {
  return (db.announcements ?? [])
    .filter((a) => a.school === schoolName)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .map((a) => ({ id: a.id, title: a.title, body: a.body, at: a.at }))
}

app.get('/api/school/lookup', auth, schoolLookupLimiter, (req, res) => {
  const code = String(req.query.code ?? '').trim().toUpperCase()
  if (!/^[A-Z]{1,3}-[A-Z]{2,4}-\d{3,5}$/.test(code)) {
    return res.status(400).json({ error: 'اكتب الكود زي ما هو مكتوب في الكارت، مثال: ST-GZ-2207 أو T-GZ-1409.' })
  }

  const schools = db.schools ?? []
  const schoolFor = (schoolCode, fallbackName) =>
    schools.find((s) => s.code === schoolCode) ?? schools.find((s) => s.name === fallbackName) ?? null

  // معلم؟
  const teacher = db.users.find((u) => u.role === 'teacher' && String(u.teacherCode ?? '').toUpperCase() === code)
  if (teacher) {
    const school = schoolFor(teacher.schoolCode, teacher.school)
    return res.json({
      found: true,
      kind: 'teacher',
      code,
      // الاسم بيظهر بس لو الكود بتاع صاحب الحساب نفسه — عشان مفيش تعداد أكواد يكشف أسماء
      mine: teacher.id === req.user.id,
      holder: teacher.id === req.user.id ? teacher.name : '',
      school: schoolView(school) ?? { code: '', name: teacher.school ?? '', stage: '', governorate: teacher.governorate ?? '', area: '' },
      level: { label: teacher.subject ? `مدرس ${teacher.subject}` : 'مدرس', className: '' },
      notices: schoolNotices(school?.name ?? teacher.school ?? ''),
    })
  }

  // طالب؟ — من حسابات الطلبة أو من كشوف الفصول
  const studentUser = db.users.find((u) => u.role === 'student' && String(u.studentCode ?? '').toUpperCase() === code)
  const classRow = db.classes.find((c) => (c.roster ?? []).some((st) => String(st.code).toUpperCase() === code))
  const rosterStudent = classRow?.roster.find((st) => String(st.code).toUpperCase() === code)
  if (studentUser || rosterStudent) {
    const school = schoolFor(studentUser?.schoolCode ?? classRow?.schoolCode, studentUser?.school)
    const points = studentUser?.points ?? rosterStudent?.points ?? 0
    const isMine = !!studentUser && studentUser.id === req.user.id
    return res.json({
      found: true,
      kind: 'student',
      code,
      mine: isMine,
      holder: isMine ? (studentUser?.name ?? '') : '',
      school: schoolView(school) ?? { code: '', name: studentUser?.school ?? '', stage: '', governorate: studentUser?.governorate ?? '', area: '' },
      level: {
        label: levelFor(points).name,
        className: studentUser?.class ?? classRow?.name ?? '',
      },
      notices: schoolNotices(school?.name ?? studentUser?.school ?? ''),
    })
  }

  return res.status(404).json({ error: 'مفيش كود بالشكل ده في مدارس النسخة التجريبية. راجع الكود مع المدرسة.' })
})

// ---------- حساب موظف حكومي: طلب تعيين ومراجعة ----------
// الطلب بيفضل معلّق لحد ما موظف موجود في نفس الجهة أو المطوّر يوافق.
// الطلب لوحده مش بيدّي أي صلاحية — الدور بيتغيّر في لحظة الموافقة بس.
const APPLICANT_ROLES = ['citizen', 'student', 'teacher', 'police', 'tourist']
const EMPLOYEE_NUMBER = /^[A-Z0-9][A-Z0-9/-]{3,19}$/

function canReviewStaffApplications(user) {
  if (!user) return false
  if (user.role === 'dev') return true
  return user.role === 'staff' && !!getAgency(user.agencyId)
}

function staffApplicationView(a) {
  const agency = getAgency(a.agencyId)
  return {
    id: a.id,
    userId: a.userId,
    applicantName: a.applicantName,
    agencyId: a.agencyId,
    agencyName: agency?.name ?? a.agencyId,
    employeeNumber: a.employeeNumber,
    note: a.note ?? '',
    status: a.status,
    createdAt: a.createdAt,
    reviewedAt: a.reviewedAt ?? null,
    reviewNote: a.reviewNote ?? '',
  }
}

app.get('/api/staff/application', auth, (req, res) => {
  const mine = (db.staffApplications ?? [])
    .filter((a) => a.userId === req.user.id)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  res.json({
    agencies: agencyList(),
    application: mine[0] ? staffApplicationView(mine[0]) : null,
    current: { role: req.user.role, agencyId: req.user.agencyId ?? null, sector: req.user.sector ?? null },
    canApply: APPLICANT_ROLES.includes(req.user.role),
    canReview: canReviewStaffApplications(req.user),
    pendingReview: canReviewStaffApplications(req.user)
      ? (db.staffApplications ?? [])
        .filter((a) => a.status === 'pending' && (req.user.role === 'dev' || a.agencyId === req.user.agencyId))
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
        .map(staffApplicationView)
      : [],
    note: 'الطلب مش بيدّي صلاحيات موظف. الصلاحيات بتتفعّل لما موظف من نفس الجهة أو المطوّر يوافق.',
  })
})

app.post('/api/staff/application', writeLimiter, auth, (req, res) => {
  const me = req.user
  if (!APPLICANT_ROLES.includes(me.role)) {
    return res.status(400).json({ error: me.role === 'staff' ? 'حسابك موظف بالفعل.' : 'الحساب ده مش محتاج طلب تعيين.' })
  }
  const agencyId = String(req.body?.agencyId ?? '')
  const agency = getAgency(agencyId)
  if (!agency) return res.status(400).json({ error: 'اختار جهة من دليل الجهات.' })
  const employeeNumber = String(req.body?.employeeNumber ?? '').trim().toUpperCase()
  if (!EMPLOYEE_NUMBER.test(employeeNumber)) return res.status(400).json({ error: 'رقم الموظف من ٤ إلى ٢٠ حرف أو رقم.' })
  const note = String(req.body?.note ?? '').trim().slice(0, 300)
  if (!db.staffApplications) db.staffApplications = []
  if (db.staffApplications.some((a) => a.userId === me.id && a.status === 'pending')) {
    return res.status(409).json({ error: 'عندك طلب مستني المراجعة بالفعل.' })
  }

  const application = {
    id: 'sa_' + crypto.randomUUID().slice(0, 8),
    userId: me.id,
    applicantName: me.name,
    agencyId,
    employeeNumber,
    note,
    status: 'pending',
    createdAt: new Date().toISOString(),
    reviewedAt: null,
    reviewedBy: null,
    reviewNote: '',
  }
  db.staffApplications.push(application)

  // إشعار للمراجعين: موظفي نفس الجهة + المطوّر
  db.users
    .filter((u) => u.role === 'dev' || (u.role === 'staff' && u.agencyId === agencyId))
    .forEach((u) => notify(u.id, 'طلب تعيين جديد', '{0} بيطلب ينضم لجهة {1}. راجعه من شاشة حساب موظف حكومي.', 'account', { 0: me.name, 1: agency.name }))
  saveDb()

  res.json({
    application: staffApplicationView(application),
    message: 'طلبك وصل للمراجعة. مش هيبقى عندك صلاحيات موظف قبل الموافقة.',
  })
})

app.post('/api/staff/applications/:id/review', writeLimiter, auth, (req, res) => {
  if (!db.staffApplications) db.staffApplications = []
  const application = db.staffApplications.find((a) => a.id === req.params.id)
  if (!application) return res.status(404).json({ error: 'الطلب مش موجود.' })
  if (!canReviewStaffApplications(req.user)) return res.status(403).json({ error: 'مراجعة الطلبات لموظفي الجهة أو المطوّر بس.' })
  if (req.user.role !== 'dev' && application.agencyId !== req.user.agencyId) {
    return res.status(403).json({ error: 'الطلب ده لجهة تانية.' })
  }
  if (application.userId === req.user.id) return res.status(403).json({ error: 'مش ممكن تراجع طلبك انت.' })
  if (application.status !== 'pending') return res.status(409).json({ error: 'الطلب اتراجع بالفعل.' })

  const applicant = db.users.find((u) => u.id === application.userId)
  if (!applicant) return res.status(409).json({ error: 'حساب مقدّم الطلب مش موجود.' })
  const agency = getAgency(application.agencyId)
  if (!agency) return res.status(409).json({ error: 'الجهة مش موجودة في الدليل.' })

  const now = new Date().toISOString()
  application.reviewedBy = req.user.id
  application.reviewedAt = now
  application.reviewNote = String(req.body?.note ?? '').trim().slice(0, 300)

  if (req.body?.action === 'reject') {
    application.status = 'rejected'
    notify(applicant.id, 'طلب التعيين اترفض', 'طلب انضمامك لجهة {0} اترفض. تقدر تقدّم تاني ببيانات أوضح.', 'account', { 0: agency.name })
    saveDb()
    return res.json({ application: staffApplicationView(application), message: 'الطلب اترفض.' })
  }
  if (req.body?.action !== 'approve') return res.status(400).json({ error: 'اختار موافقة أو رفض.' })
  if (applicant.role !== 'citizen' && applicant.role !== 'student' && applicant.role !== 'teacher' && applicant.role !== 'police' && applicant.role !== 'tourist') {
    return res.status(409).json({ error: 'الحساب ده مش من نوع الحسابات اللي بتتحوّل لموظف.' })
  }

  // هنا بس بياخد صلاحيات الموظف
  applicant.role = 'staff'
  applicant.agencyId = application.agencyId
  applicant.sector = agency.sector
  applicant.staffApprovedAt = now
  applicant.staffApprovedBy = req.user.id
  application.status = 'approved'

  notify(applicant.id, 'تم اعتماد حسابك كموظف', 'حسابك بقى موظف في جهة {0}. تقدر تدخل طابور بلاغات الجهة من لوحة الموظف.', 'account', { 0: agency.name })
  saveDb()
  res.json({ application: staffApplicationView(application), message: `الحساب بقى موظف في ${agency.name}.` })
})

// ---------- وضع السائح ----------

// بيرجّع مكتبة المعالم + الأماكن المقيّمة + السفارة والطيران حسب بلد السائح
app.get('/api/tourist', auth, (req, res) => {
  const asked = String(req.query.country || '').toUpperCase()
  const country = ORIGINS[asked] ? asked : 'DE'
  res.json({
    landmarks: LANDMARKS,
    places: PLACES,
    embassy: EMBASSIES[country],
    origin: ORIGINS[country],
    countries: Object.keys(ORIGINS).map((id) => ({ id, ...ORIGINS[id].country })),
    languages: LANGUAGES,
    stayPlans: STAY_PLANS,
  })
})

// ---------- التعرف على المعالم بالذكاء الاصطناعي ----------

// المفتاح بيتقرأ من السيرفر أولًا، وبعده من متغيرات البيئة. عمرو ما بيوصل للفرونت.
function aiKey() {
  const stored = decryptSecret(db.config?.aiKey)
  if (stored) return { provider: 'gemini', key: stored }
  if (process.env.GEMINI_API_KEY) return { provider: 'gemini', key: process.env.GEMINI_API_KEY }
  if (process.env.OPENAI_API_KEY) return { provider: 'openai', key: process.env.OPENAI_API_KEY }
  return null
}

const IDENTIFY_PROMPT = [
  'You identify Egyptian landmarks from a photo.',
  'Answer with exactly one id from this list, or the word unknown.',
  LANDMARKS.map((l) => `${l.id}: ${l.name.en}`).join('\n'),
  'Reply with the id only.',
].join('\n')

// بنسأل المزوّد ونرجّع id المعلم (أو null لو مش متأكد)
async function identifyLandmark(provider, key, image) {
  const base64 = image.split(',')[1] || ''
  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 20,
        messages: [{ role: 'user', content: [
          { type: 'text', text: IDENTIFY_PROMPT },
          { type: 'image_url', image_url: { url: image } },
        ] }],
      }),
    })
    if (!res.ok) throw new Error('openai ' + res.status)
    const data = await res.json()
    return String(data.choices?.[0]?.message?.content || '')
  }

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [
        { text: IDENTIFY_PROMPT },
        { inline_data: { mime_type: 'image/jpeg', data: base64 } },
      ] }],
    }),
  })
  if (!res.ok) throw new Error('gemini ' + res.status)
  const data = await res.json()
  return String(data.candidates?.[0]?.content?.parts?.[0]?.text || '')
}

app.post('/api/tourist/identify', writeLimiter, auth, async (req, res) => {
  const image = String(req.body?.image || '')
  if (!/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return res.status(400).json({ error: 'ابعت صورة صحيحة.' })
  }
  if (image.length > 4_000_000) return res.status(400).json({ error: 'الصورة كبيرة، جرّب صورة أصغر.' })

  const ai = aiKey()
  // مفيش مفتاح؟ بنرجع للمكتبة المختارة (والفرونت بيقول ده بصراحة)
  if (!ai) return res.json({ source: 'library', landmarkId: null, matched: false })

  try {
    const answer = (await identifyLandmark(ai.provider, ai.key, image)).toLowerCase()
    const hit = LANDMARKS.find((l) => answer.includes(l.id))
    return res.json({ source: 'ai', landmarkId: hit ? hit.id : null, matched: !!hit })
  } catch (err) {
    console.error('identify failed:', err.message)
    return res.json({ source: 'ai-error', landmarkId: null, matched: false })
  }
})

// ---------- الإعدادات ----------

const APP_VERSION = '1.0.0'
const GOVERNORATES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الدقهلية', 'الشرقية', 'المنوفية', 'أسيوط', 'الأقصر', 'أسوان']

function settingsFor(user) {
  return {
    animations: user.settings?.animations ?? 'auto',
    splash: user.settings?.splash ?? 'short',
    notifications: {
      reports: true, points: true, family: true, emergency: true, support: true,
      ...(user.settings?.notifications ?? {}),
    },
    language: ['ar', 'en', 'fr'].includes(user.settings?.language) ? user.settings.language : 'ar',
    governorate: user.settings?.governorate ?? user.governorate ?? 'الجيزة',
    privacy: {
      location: user.settings?.privacy?.location === 'none' ? 'none' : 'family',
      showNameInReports: !!user.settings?.privacy?.showNameInReports,
    },
  }
}

// حالة مفتاح الذكاء الاصطناعي: بنقول متسطب ولا لأ، ومصدره، ومش بنرجّع المفتاح أبدًا
function aiStatus() {
  if (db.config?.aiKey) return { configured: true, source: 'stored' }
  if (process.env.GEMINI_API_KEY) return { configured: true, source: 'gemini-env' }
  if (process.env.OPENAI_API_KEY) return { configured: true, source: 'openai-env' }
  return { configured: false, source: 'none' }
}

app.get('/api/settings', auth, (req, res) => {
  res.json({
    settings: settingsFor(req.user),
    governorates: GOVERNORATES,
    version: APP_VERSION,
    about: 'لازم — مبادرة مصر الرقمية · نسخة تجريبية',
    ai: aiStatus(),
    canEditAiKey: req.user.role === 'dev',
  })
})

// حفظ الإعدادات — كل مفتاح بيتحقق منه لوحده
app.patch('/api/settings', auth, (req, res) => {
  const u = req.user
  const body = req.body || {}
  const next = settingsFor(u)

  if (body.animations !== undefined) {
    if (!['auto', 'on', 'off'].includes(body.animations)) return res.status(400).json({ error: 'اختيار الحركة غير صحيح.' })
    next.animations = body.animations
  }
  if (body.splash !== undefined) {
    if (!['full', 'short'].includes(body.splash)) return res.status(400).json({ error: 'طول السبلاش غير صحيح.' })
    next.splash = body.splash
  }
  if (body.notifications) {
    for (const key of ['reports', 'points', 'family', 'emergency', 'support']) {
      if (body.notifications[key] !== undefined) next.notifications[key] = !!body.notifications[key]
    }
  }
  if (body.language !== undefined) {
    if (!['ar', 'en', 'fr'].includes(body.language)) return res.status(400).json({ error: 'اللغة غير مدعومة.' })
    next.language = body.language
    u.language = body.language // نفس اللغة بتستخدمها شاشات السائح والمحتوى
  }
  if (body.governorate !== undefined) {
    if (!GOVERNORATES.includes(body.governorate)) return res.status(400).json({ error: 'المحافظة غير معروفة.' })
    next.governorate = body.governorate
  }
  if (body.privacy) {
    if (body.privacy.location !== undefined) {
      if (!['family', 'none'].includes(body.privacy.location)) return res.status(400).json({ error: 'اختيار الخصوصية غير صحيح.' })
      next.privacy.location = body.privacy.location
    }
    if (body.privacy.showNameInReports !== undefined) {
      next.privacy.showNameInReports = !!body.privacy.showNameInReports
    }
  }

  // مفتاح الذكاء الاصطناعي: بيتحفظ على السيرفر بس (مشفّر)، ومحدش يقدر يقراه من الفرونت.
  // تغييره صلاحية إدارية (dev) — مش أي موظف، لأنه مفتاح عام لكل التطبيق.
  if (body.aiKey !== undefined) {
    if (req.user.role !== 'dev') return res.status(403).json({ error: 'المفتاح ده بيتظبط من حساب المطوّر بس.' })
    const key = String(body.aiKey || '').trim()
    if (key && (key.length < 20 || key.length > 200 || /\s/.test(key))) {
      return res.status(400).json({ error: 'المفتاح شكله غلط.' })
    }
    db.config.aiKey = key ? encryptSecret(key) : null
  }

  u.settings = next
  saveDb()
  res.json({ settings: next, message: 'الإعدادات اتحفظت', ai: aiStatus() })
})

// ---------- الأجهزة ----------

function deviceView(d) {
  return { id: d.id, name: d.name, type: d.type, city: d.city, lastActiveAt: d.lastActiveAt, current: !!d.current }
}

app.get('/api/devices', auth, (req, res) => {
  const devices = db.devices
    .filter((d) => d.userId === req.user.id)
    .sort((a, b) => (a.current === b.current ? b.lastActiveAt.localeCompare(a.lastActiveAt) : a.current ? -1 : 1))
    .map(deviceView)
  res.json({ devices })
})

// تسجيل خروج جهاز تاني: بيشيل الجهاز وبيبطّل الجلسة اللي عليه فعلاً
app.post('/api/devices/:id/signout', auth, (req, res) => {
  const device = db.devices.find((d) => d.id === req.params.id && d.userId === req.user.id)
  if (!device) return res.status(404).json({ error: 'الجهاز مش موجود في حسابك.' })
  if (device.current) return res.status(400).json({ error: 'مش ممكن تسجّل خروج الجهاز اللي انت عليه.' })
  if (device.sessionKey && !revokeSession(device.sessionKey)) {
    db.devices = db.devices.filter((d) => d.id !== device.id)
  }
  saveDb()
  res.json({ removed: true, devices: db.devices.filter((d) => d.userId === req.user.id).map(deviceView) })
})




// ---------- مبادرات النظافة ----------

function initiativeView(i, viewer) {
  return {
    id: i.id,
    title: i.title,
    place: i.place,
    area: i.area,
    description: i.description,
    beforePhoto: i.beforePhoto || null,
    afterPhoto: i.afterPhoto || null,
    videoName: i.videoName || null,
    videoSize: i.videoSize || null,
    status: i.status,
    points: i.points,
    authorName: i.authorName,
    mine: i.userId === viewer.id,
    createdAt: i.createdAt,
    reviewedAt: i.reviewedAt || null,
    demoPhotos: !!i.demoPhotos,
  }
}

app.get('/api/initiatives', auth, (req, res) => {
  const reviewer = canReviewInitiatives(req.user)
  const items = db.initiatives
    // المعلّق والمرفوض خاصين بصاحبه والمراجع المعيّن بس — اللي ينشر للناس هو المعتمد
    .filter((i) => i.status === 'approved' || i.userId === req.user.id || reviewer)
    .slice()
    .sort((a, b) => (a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === 'review' ? -1 : 1))
    .map((i) => initiativeView(i, req.user))
  res.json({
    items,
    rules: POINTS_TABLE,
    canReview: reviewer,
    note: 'الفيديو في النسخة التجريبية بيتسجل بالاسم والحجم بس — استضافته محتاجة مساحة تخزين على السيرفر.',
  })
})

app.post('/api/initiatives', writeLimiter, auth, async (req, res) => {
  const { title, place, description, beforePhoto, afterPhoto, videoName, videoSize } = req.body || {}
  if (!title || String(title).trim().length < 6) return res.status(400).json({ error: 'اكتب عنوان للمبادرة (٦ حروف على الأقل).' })
  if (!place || String(place).trim().length < 3) return res.status(400).json({ error: 'اكتب مكان المبادرة.' })
  if (!description || String(description).trim().length < 20) return res.status(400).json({ error: 'اكتب تفاصيل الشغل (٢٠ حرف على الأقل).' })
  // الصور بتتعاد كتابتها على السيرفر قبل التخزين (بيانات وصفية بتتشال)
  let cleanBefore = null
  let cleanAfter = null
  for (const [value, set] of [[beforePhoto, (v) => { cleanBefore = v }], [afterPhoto, (v) => { cleanAfter = v }]]) {
    if (!value) continue
    const clean = await sanitizePhoto(value)
    if (!clean.ok) return res.status(400).json({ error: 'الصورة مش مقبولة. جرّب صورة JPEG أو PNG أصغر.' })
    set(clean.dataUrl)
  }

  const item = {
    id: 'in_' + crypto.randomUUID().slice(0, 8),
    userId: req.user.id,
    authorName: req.user.name,
    title: String(title).trim(),
    place: String(place).trim(),
    area: req.user.governorate || 'مصر',
    description: String(description).trim(),
    beforePhoto: cleanBefore,
    afterPhoto: cleanAfter,
    videoName: videoName ? String(videoName).slice(0, 120) : null,
    videoSize: Number(videoSize) || null,
    status: 'review', // مستنية مراجعة الجهة قبل النقاط
    points: ECONOMY.cleanup,
    createdAt: new Date().toISOString(),
    reviewedAt: null,
  }
  db.initiatives.push(item)
  notify(req.user.id, 'مبادرتك في المراجعة', '«{0}» وصلت للمراجعة. بعد الموافقة بتاخد {1} نقطة.', 'points', { 0: item.title, 1: item.points })
  saveDb()
  res.json({ initiative: initiativeView(item, req.user) })
})

// مراجعة مبادرات النظافة: موظف قطاع التنمية المحلية/جهة تابعة له بس — مش أي موظف
function canReviewInitiatives(user) {
  if (!user || user.role !== 'staff') return false
  return user.sector === 'local' || getAgency(user.agencyId)?.sector === 'local'
}

// اعتماد أو رفض مبادرة — للنطاق المسؤول بس، والنقاط بتتصرف مرة واحدة
app.post('/api/initiatives/:id/review', writeLimiter, auth, (req, res) => {
  if (!canReviewInitiatives(req.user)) return res.status(403).json({ error: 'مراجعة المبادرات لموظفي قطاع التنمية المحلية بس.' })
  const item = db.initiatives.find((i) => i.id === req.params.id)
  if (!item) return res.status(404).json({ error: 'المبادرة مش موجودة.' })
  if (item.status !== 'review') return res.status(409).json({ error: 'المبادرة اتراجعت بالفعل.' })

  if (req.body?.action === 'reject') {
    item.status = 'rejected'
    item.reviewedAt = new Date().toISOString()
    notify(item.userId, 'مبادرتك اترفضت', '«{0}» محتاجة صور أوضح للنتيجة النهائية.', 'points', { 0: item.title })
    saveDb()
    return res.json({ initiative: initiativeView(item, req.user) })
  }

  item.status = 'approved'
  item.reviewedAt = new Date().toISOString()
  const owner = db.users.find((u) => u.id === item.userId)
  if (owner) {
    const earned = addTransaction(owner, `مبادرة نظافة معتمدة — ${item.title}`, item.points, `tx_init_${item.id}`)?.points ?? 0
    notify(item.userId, 'مبادرتك اتعمدت', '«{0}» اتعمدت واتضافتلك {1} نقطة.', 'points', { 0: item.title, 1: earned })
  }
  saveDb()
  res.json({ initiative: initiativeView(item, req.user) })
})

// ---------- اقتراحات المواطنين ----------

function suggestionView(sg, viewer) {
  return {
    id: sg.id,
    title: sg.title,
    place: sg.place,
    area: sg.area,
    sector: sg.sector,
    description: sg.description,
    photo: sg.photo || null,
    supports: sg.supports,
    status: sg.status,
    authorName: sg.authorName,
    mine: sg.userId === viewer.id,
    supportedByMe: (sg.supporters || []).includes(viewer.id),
    createdAt: sg.createdAt,
  }
}

app.get('/api/suggestions', auth, (req, res) => {
  const items = db.suggestions
    .slice()
    .sort((a, b) => b.supports - a.supports || b.createdAt.localeCompare(a.createdAt))
    .map((sg) => suggestionView(sg, req.user))
  res.json({ items, mineCount: items.filter((i) => i.mine).length })
})

app.post('/api/suggestions', writeLimiter, auth, async (req, res) => {
  const { title, place, description, photo, sector } = req.body || {}
  if (!title || String(title).trim().length < 6) return res.status(400).json({ error: 'اكتب عنوان واضح للاقتراح (٦ حروف على الأقل).' })
  if (!place || String(place).trim().length < 3) return res.status(400).json({ error: 'اكتب المكان.' })
  if (!description || String(description).trim().length < 20) return res.status(400).json({ error: 'اكتب تفاصيل الاقتراح (٢٠ حرف على الأقل).' })
  if (String(description).length > 500) return res.status(400).json({ error: 'التفاصيل ٥٠٠ حرف كحد أقصى.' })
  let cleanPhoto = null
  if (photo) {
    const clean = await sanitizePhoto(photo)
    if (!clean.ok) return res.status(400).json({ error: 'الصورة مش مقبولة. جرّب صورة JPEG أو PNG أصغر.' })
    cleanPhoto = clean.dataUrl
  }

  const sg = {
    id: 'sg_' + crypto.randomUUID().slice(0, 8),
    userId: req.user.id,
    authorName: req.user.name,
    title: String(title).trim(),
    place: String(place).trim(),
    area: req.user.governorate || 'مصر',
    sector: String(sector || 'local'),
    description: String(description).trim(),
    photo: cleanPhoto,
    supports: 0,
    supporters: [],
    status: 'open',
    createdAt: new Date().toISOString(),
  }
  db.suggestions.push(sg)
  notify(req.user.id, 'اقتراحك اتسجل', '«{0}» ظهر للناس تقدر تدعمه. الاقتراحات المعتمدة بتدي {1} نقطة.', 'reports', { 0: sg.title, 1: ECONOMY.suggestion })
  saveDb()
  res.json({ suggestion: suggestionView(sg, req.user) })
})

// دعم اقتراح — مرة واحدة لكل مستخدم
app.post('/api/suggestions/:id/support', writeLimiter, auth, (req, res) => {
  const sg = db.suggestions.find((x) => x.id === req.params.id)
  if (!sg) return res.status(404).json({ error: 'الاقتراح مش موجود.' })
  if (sg.userId === req.user.id) return res.status(400).json({ error: 'مش ممكن تدعم اقتراحك انت.' })
  sg.supporters = sg.supporters || []
  if (sg.supporters.includes(req.user.id)) return res.status(409).json({ error: 'انت دعمت الاقتراح ده قبل كده.' })
  sg.supporters.push(req.user.id)
  sg.supports += 1
  saveDb()
  res.json({ suggestion: suggestionView(sg, req.user) })
})

// ---------- البطاقة التموينية ----------

app.get('/api/ration', auth, (req, res) => {
  const card = db.ration && db.ration.userId === req.user.id ? db.ration : null
  const purchases = db.rationPurchases
    .filter((p) => p.userId === req.user.id)
    .sort((a, b) => b.at.localeCompare(a.at))
  res.json({
    card,
    purchases,
    // رصيد نقاط «لازم» جانب رصيد البطاقة عشان الفرق يبقى واضح
    walletPoints: req.user.points,
    // التحويل من نقاط لازم لرصيد البطاقة بيتم من المحفظة
    convertRate: 60,
  })
})

// ---------- الفواتير والدفع ----------

const BILL_TYPES = ['electricity', 'gas', 'water', 'school']

// الدفع محاكاة: مفيش بوابة دفع متوصلة، وبنقول ده في الـAPI والواجهة
app.get('/api/bills', auth, (req, res) => {
  const bills = db.bills
    .filter((b) => b.userId === req.user.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const receipts = db.receipts
    .filter((r) => r.userId === req.user.id)
    .sort((a, b) => b.at.localeCompare(a.at))
  res.json({
    bills,
    receipts,
    types: BILL_TYPES,
    simulated: true,
    notice: 'الدفع هنا محاكاة للعرض: مفيش فلوس بتتحصل فعلًا. التحصيل الحقيقي محتاج اتفاقية مع بوابة دفع معتمدة.',
  })
})

app.post('/api/bills/:id/pay', writeLimiter, auth, (req, res) => {
  const bill = db.bills.find((b) => b.id === req.params.id && b.userId === req.user.id)
  if (!bill) return res.status(404).json({ error: 'الفاتورة مش موجودة في حسابك.' })
  if (bill.status === 'paid') return res.status(409).json({ error: 'الفاتورة مدفوعة بالفعل.' })

  const seq = 200 + db.receipts.length
  const receipt = {
    id: 'rc_' + crypto.randomUUID().slice(0, 8),
    userId: req.user.id,
    billId: bill.id,
    type: bill.type,
    provider: bill.provider,
    amount: bill.amount,
    receiptNo: `RCP-2026-0${seq}`,
    at: new Date().toISOString(),
    simulated: true,
  }
  bill.status = 'paid'
  bill.paidAt = receipt.at
  db.receipts.push(receipt)
  notify(req.user.id, 'تم تسجيل دفع فاتورة', '{0} — {1} جنيه (محاكاة، إيصال {2}).', 'points', { 0: bill.provider, 1: bill.amount, 2: receipt.receiptNo })
  saveDb()

  res.json({ receipt, bill, message: 'تم تسجيل الدفع (محاكاة) وإصدار إيصال.' })
})

// ---------- المحفظة ----------

app.get('/api/wallet', auth, (req, res) => {
  const transactions = db.transactions
    .filter((t) => t.userId === req.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  res.json({ points: req.user.points, transactions })
})

app.post('/api/wallet/redeem', auth, (req, res) => {
  // الاستبدال بيحوّل نقاط لفلوس/خدمات، فبيحتاج رقم متأكد الأول
  if (!req.user.verified) {
    return res.status(403).json({
      error: 'لازم تأكد رقم موبايلك الأول عشان تستبدل نقاط.',
      code: 'VERIFY_REQUIRED',
    })
  }
  const { optionId, points } = req.body || {}
  const option = REDEEM_OPTIONS.find((o) => o.id === optionId)
  if (!option) return res.status(400).json({ error: 'اختيار الاستبدال غير صحيح.' })
  const amount = Number(points)
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'اكتب عدد نقاط صحيح.' })
  if (amount < option.min) return res.status(400).json({ error: `أقل مبلغ للاستبدال ${option.min} نقطة.` })
  if (amount % option.rate !== 0) return res.status(400).json({ error: `النقاط لازم تكون مضاعفات ${option.rate}.` })
  if (amount > req.user.points) return res.status(400).json({ error: 'رصيدك مش كفاية.' })

  const units = amount / option.rate
  const label = option.id === 'cash'
    ? `${units} جنيه على المحفظة`
    : option.id === 'ration'
      ? `${units} رغيف على البطاقة التموينية`
      : `${units} باقة إنترنت (5 جيجا)`

  const tx = addTransaction(req.user, `استبدال: ${label}`, -amount)
  notify(req.user.id, 'تم الاستبدال', '{0} — اخصمنا {1} نقطة من رصيدك.', 'points', { 0: label, 1: amount })
  saveDb()

  res.json({ points: req.user.points, transaction: tx, message: `تم استبدال ${amount} نقطة بـ ${label}` })
})

// ---------- المصادقة الثنائية (TOTP) ----------
// الكود بيتحسب من سر مخزّن على السيرفر + الوقت، زي تطبيقات المصادقة.
// مفيش مكتبة خارجية: HMAC-SHA1 على عدّاد الثلاثين ثانية (RFC 6238).

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Encode(buf) {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}

function base32Decode(str) {
  let bits = 0
  let value = 0
  const out = []
  for (const ch of String(str).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    value = (value << 5) | B32.indexOf(ch)
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

function totpCode(secret, atMs = Date.now(), step = 30) {
  const counter = Math.floor(atMs / 1000 / step)
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(counter))
  const hmac = crypto.createHmac('sha1', base32Decode(secret)).update(buf).digest()
  const offset = hmac[hmac.length - 1] & 0xf
  const bin = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3]
  return String(bin % 1000000).padStart(6, '0')
}

// بنقبل الكود الحالي واللي قبله وبعده (±٣٠ ثانية) عشان فروق الساعة،
// وبيرجع رقم الخطوة الزمنية لو الكود صالح، أو 0.
// أي كود خطوته <= آخر خطوة استخدمت بيتقبلش تاني (منع إعادة الاستخدام).
function verifyTotp(secret, code, lastStep = 0) {
  if (!secret) return 0
  const clean = String(code || '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(clean)) return 0
  const now = Date.now()
  for (const offset of [0, -1, 1]) {
    const at = now + offset * 30000
    const step = Math.floor(at / 1000 / 30)
    if (step <= lastStep) continue
    if (totpCode(secret, at) === clean) return step
  }
  return 0
}

// ---------- حسابي: تصدير البيانات، المصادقة الثنائية، حذف الحساب ----------

app.get('/api/account/export', auth, (req, res) => {
  const me = req.user
  // كل حاجة محفوظة عن المستخدم، من غير أي أسرار (باسورد، سر المصادقة، جلسات)
  res.json({
    exportedAt: new Date().toISOString(),
    note: 'ده كل اللي التطبيق محفوظ عنك. الباسورد وسر المصادقة مش بيتصدّروا لأنهم مشفّرين ومش بيتقروا.',
    account: {
      ...publicUser(me),
      settings: me.settings ?? null,
      familyCode: me.familyCode ?? null,
    },
    reports: db.reports.filter((r) => r.userId === me.id),
    transactions: db.transactions.filter((t) => t.userId === me.id),
    notifications: db.notifications
      .filter((n) => n.userId === me.id)
      .map((n) => ({ ...n, category: n.category || 'general' })),
    // بيانات العيلة المصدّرة: حقول صاحب الحساب بس، وبيانات الطرف التاني بعد الموافقة فقط
    family: db.family.filter((f) => f.ownerId === me.id).map((f) => ({
      id: f.id,
      relation: f.relation,
      status: f.status,
      name: f.status === 'accepted' ? f.name : '',
      phone: f.status === 'accepted' ? f.phone : '',
      area: f.status === 'accepted' ? f.area : '',
      createdAt: f.createdAt,
    })),
    devices: db.devices.filter((d) => d.userId === me.id),
    tickets: db.tickets.filter((t) => t.userId === me.id),
    initiatives: db.initiatives.filter((i) => i.userId === me.id),
    suggestions: db.suggestions.filter((s) => s.userId === me.id),
    ration: db.ration && db.ration.userId === me.id ? db.ration : null,
    bills: db.bills.filter((b) => b.userId === me.id),
  })
})

// البيانات الكاملة (رقم قومي/تليفون/إيميل) بترجع بس بعد تأكيد كلمة المرور —
// الردود العادية بترجع القيم مقنّعة.
app.post('/api/account/identity', accountIpLimiter, writeLimiter, auth, async (req, res, next) => {
  const pass = String(req.body?.password || '')
  if (!pass || pass.length > 128) return res.status(400).json({ error: 'اكتب كلمة المرور.' })
  try {
    const { hash } = await hashPasswordAsync(pass, req.user.salt)
    const a = Buffer.from(hash, 'hex')
    const b = Buffer.from(req.user.hash, 'hex')
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(400).json({ error: 'كلمة المرور غلط.' })
    res.json({
      nationalId: req.user.nationalId ?? '',
      phone: req.user.phone ?? '',
      email: req.user.email ?? '',
      note: 'البيانات الكاملة بتظهر بعد تأكيد كلمة المرور بس.',
    })
  } catch (err) { next(err) }
})

app.get('/api/account/security', auth, (req, res) => {
  res.json({
    verified: !!req.user.verified,
    verifiedAt: req.user.verifiedAt ?? null,
    twoFactor: !!req.user.twoFactor,
    phone: maskPhone(req.user.phone),
    note: 'المصادقة الثنائية بتشتغل بتطبيق مصادقة (Google Authenticator أو أي تطبيق TOTP). مفيش رسالة SMS في النسخة دي.',
  })
})

app.post('/api/account/2fa/setup', auth, (req, res) => {
  if (req.user.twoFactor) return res.status(400).json({ error: 'المصادقة الثنائية شغالة بالفعل.' })
  const secret = base32Encode(crypto.randomBytes(20))
  // السر بيتحفظ مشفّر مؤقتًا لحد ما المستخدم يأكد أول كود
  req.user.totpPending = encryptSecret(secret)
  saveDb()
  const label = encodeURIComponent(`لازم:${req.user.username || req.user.name}`)
  res.json({
    secret,
    otpauth: `otpauth://totp/${label}?secret=${secret}&issuer=lazem&digits=6&period=30`,
    // في وضع الديمو بس: الكود الحالي معروض عشان التجربة من غير تطبيق
    demoCode: DEMO_MODE ? totpCode(secret) : undefined,
    note: 'افتح تطبيق المصادقة وضيف السر ده، أو استخدم الكود اللي تحت في وضع الديمو.',
  })
})

app.post('/api/account/2fa/enable', writeLimiter, auth, (req, res) => {
  const secret = decryptSecret(req.user.totpPending)
  if (!secret) return res.status(400).json({ error: 'ابدأ الإعداد الأول.' })
  const step = verifyTotp(secret, req.body?.code)
  if (!step) return res.status(400).json({ error: 'الكود غلط، جرّب الكود اللي في التطبيق.' })
  req.user.totpSecret = encryptSecret(secret)
  req.user.totpLastStep = step
  req.user.twoFactor = true
  delete req.user.totpPending
  notify(req.user.id, 'المصادقة الثنائية اتفعّلت', 'من دلوقتي أي دخول لحسابك محتاج كود من تطبيق المصادقة.', 'account')
  saveDb()
  res.json({ twoFactor: true, message: 'المصادقة الثنائية اتفعّلت.' })
})

app.post('/api/account/2fa/disable', writeLimiter, auth, (req, res) => {
  if (!req.user.twoFactor) return res.status(400).json({ error: 'المصادقة الثنائية مش شغالة.' })
  const step = verifyTotp(decryptSecret(req.user.totpSecret), req.body?.code, req.user.totpLastStep ?? 0)
  if (!step) return res.status(400).json({ error: 'الكود غلط.' })
  req.user.twoFactor = false
  delete req.user.totpSecret
  delete req.user.totpLastStep
  notify(req.user.id, 'المصادقة الثنائية اتقفلت', 'الدخول بقى بالباسورد بس. لو مش إنت اللي عملت كده، غيّر الباسورد.', 'account')
  saveDb()
  res.json({ twoFactor: false, message: 'المصادقة الثنائية اتقفلت.' })
})

app.post('/api/account/delete', writeLimiter, auth, async (req, res) => {
  const me = req.user
  if (me.role === 'dev' || me.role === 'committee') {
    return res.status(403).json({ error: 'حساب المراقبة أو المطوّر مش بيتحذف من التطبيق.' })
  }
  const pass = String(req.body?.password || '')
  if (String(req.body?.confirm || '').trim() !== 'احذف حسابي') {
    return res.status(400).json({ error: 'اكتب «احذف حسابي» في خانة التأكيد.' })
  }
  const { hash } = await hashPasswordAsync(pass, me.salt)
  const a = Buffer.from(hash, 'hex')
  const b = Buffer.from(me.hash, 'hex')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ error: 'كلمة المرور غلط.' })
  }

  const id = me.id
  db.users = db.users.filter((u) => u.id !== id)
  db.reports = db.reports.filter((r) => r.userId !== id)
  db.transactions = db.transactions.filter((t) => t.userId !== id)
  db.notifications = db.notifications.filter((n) => n.userId !== id)
  db.devices = db.devices.filter((d) => d.userId !== id)
  db.tickets = db.tickets.filter((t) => t.userId !== id)
  db.initiatives = db.initiatives.filter((i) => i.userId !== id)
  db.suggestions = db.suggestions.filter((s) => s.userId !== id)
  db.bills = db.bills.filter((b) => b.userId !== id)
  db.sessions = Object.fromEntries(Object.entries(db.sessions).filter(([, v]) => v.userId !== id))
  // كل البيانات المرتبطة (أكواد، طلبات تعيين، درجات، كروت، إيصالات، سجلات)
  if (db.otps) delete db.otps[id]
  db.staffApplications = (db.staffApplications ?? []).filter((x) => x.userId !== id && x.reviewedBy !== id)
  db.grades = (db.grades ?? []).filter((g) => g.studentId !== id)
  db.rationPurchases = (db.rationPurchases ?? []).filter((p) => p.userId !== id)
  db.receipts = (db.receipts ?? []).filter((r) => r.userId !== id)
  if (db.ration && db.ration.userId === id) db.ration = null
  db.family = db.family.filter((f) => f.ownerId !== id && f.memberUserId !== id)
  saveDb()

  res.json({ deleted: true, message: 'حسابك وكل بياناته اتمسحوا من قاعدة البيانات.' })
})

// ---------- الدعم: المواطن يسأل، والدعم يرد ----------

const TICKET_STATUS = ['open', 'answered', 'closed']

// كل رسالة من المواطن للدعم بتكلف 3 نقاط، وأقصى طول 1000 حرف (بالمسافات)
const MESSAGE_COST = ECONOMY.supportMessage
const MESSAGE_MAX = 1000

// بنخصم النقاط مرة واحدة بس لكل رسالة: لو الفرونت بعت نفس clientId تاني، مش بنخصم تاني
function chargeMessage(user, clientId) {
  if (user.role === 'support' || user.role === 'dev') return { ok: true, charged: 0 }
  if (user.points < MESSAGE_COST) {
    return { ok: false, error: `كل رسالة بـ ${MESSAGE_COST} نقاط، ورصيدك ${user.points}. محتاج ${MESSAGE_COST - user.points} نقطة كمان.` }
  }
  const txId = clientId ? `msg_${String(clientId).slice(0, 60)}` : null
  if (txId && db.transactions.some((t) => t.id === txId)) return { ok: true, charged: 0 }
  addTransaction(user, 'رسالة للدعم', -MESSAGE_COST, txId ?? undefined)
  return { ok: true, charged: MESSAGE_COST }
}

const ticketFor = (t, viewer) => ({
  ...t,
  ownerName: viewer.role === 'support' || viewer.role === 'dev'
    ? (db.users.find((u) => u.id === t.userId)?.name ?? 'مواطن')
    : undefined,
})

app.get('/api/support', auth, (req, res) => {
  const staff = req.user.role === 'support' || req.user.role === 'dev'
  const items = db.tickets
    .filter((t) => (staff ? true : t.userId === req.user.id))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((t) => ticketFor(t, req.user))
  res.json({ items, staff })
})

app.post('/api/support', writeLimiter, auth, (req, res) => {
  const { subject, category, text } = req.body || {}
  if (!subject || String(subject).trim().length < 4) return res.status(400).json({ error: 'اكتب موضوع واضح (4 حروف على الأقل).' })
  if (!text || String(text).trim().length < 10) return res.status(400).json({ error: 'اكتب تفاصيل المشكلة (10 حروف على الأقل).' })
  if (String(subject).length > 120) return res.status(400).json({ error: 'الموضوع طويل شوية، اختصره.' })
  if (String(text).length > MESSAGE_MAX) return res.status(400).json({ error: `أقصى طول للرسالة ${MESSAGE_MAX} حرف (بالمسافات).` })

  // الرسالة بتتكلف نقاط، فبنتأكد من الرصيد قبل ما نكتب أي حاجة
  const charge = chargeMessage(req.user, req.body?.clientId)
  if (!charge.ok) return res.status(400).json({ error: charge.error })

  const nowIso = new Date().toISOString()
  const ticket = {
    id: crypto.randomUUID(),
    userId: req.user.id,
    subject: String(subject).trim(),
    category: String(category || 'استفسار عام'),
    status: 'open',
    createdAt: nowIso,
    updatedAt: nowIso,
    messages: [{
      id: crypto.randomUUID(), from: 'user', authorName: req.user.name,
      text: String(text).trim(), at: nowIso,
    }],
  }
  db.tickets.push(ticket)
  saveDb()
  res.json({ ticket, message: 'وصلت للدعم. الرد هيظهر في نفس الصفحة.' })
})

app.post('/api/support/:id/reply', writeLimiter, auth, (req, res) => {
  const ticket = db.tickets.find((t) => t.id === req.params.id)
  if (!ticket) return res.status(404).json({ error: 'التذكرة مش موجودة.' })
  const staff = req.user.role === 'support' || req.user.role === 'dev'
  if (!staff && ticket.userId !== req.user.id) return res.status(403).json({ error: 'مش مسموح.' })
  if (ticket.status === 'closed') return res.status(400).json({ error: 'التذكرة مقفولة.' })

  const text = String(req.body?.text || '').trim()
  if (text.length < 2) return res.status(400).json({ error: 'اكتب ردك الأول.' })
  if (text.length > MESSAGE_MAX) return res.status(400).json({ error: `أقصى طول للرسالة ${MESSAGE_MAX} حرف (بالمسافات).` })

  // المواطن بيدفع 3 نقاط على الرسالة، والدعم بيرد ببلاش
  const charge = chargeMessage(req.user, req.body?.clientId)
  if (!charge.ok) return res.status(400).json({ error: charge.error })

  const nowIso = new Date().toISOString()
  ticket.messages.push({
    id: crypto.randomUUID(), from: staff ? 'support' : 'user',
    authorName: req.user.name, text, at: nowIso,
  })
  ticket.status = staff ? 'answered' : 'open'
  ticket.updatedAt = nowIso
  if (staff) {
    notify(ticket.userId, 'رد جديد من الدعم', 'على تذكرة «{0}».', 'support', { 0: ticket.subject })
  }
  saveDb()
  res.json({ ticket: ticketFor(ticket, req.user) })
})

app.post('/api/support/:id/close', auth, (req, res) => {
  const ticket = db.tickets.find((t) => t.id === req.params.id)
  if (!ticket) return res.status(404).json({ error: 'التذكرة مش موجودة.' })
  const staff = req.user.role === 'support' || req.user.role === 'dev'
  if (!staff && ticket.userId !== req.user.id) return res.status(403).json({ error: 'مش مسموح.' })
  ticket.status = 'closed'
  ticket.updatedAt = new Date().toISOString()
  saveDb()
  res.json({ ticket: ticketFor(ticket, req.user) })
})

// ---------- لجنة المراقبة: سجل النقاط وبس ----------

app.get('/api/committee/points', auth, requireRole('committee', 'dev'), (req, res) => {
  const entries = [...db.transactions]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((t) => {
      const owner = db.users.find((u) => u.id === t.userId)
      return {
        id: t.id,
        at: t.createdAt,
        userName: owner?.name ?? 'حساب محذوف',
        role: owner?.role ?? null,
        title: t.title,
        points: t.points,
      }
    })
  const awarded = entries.filter((e) => e.points > 0).reduce((n, e) => n + e.points, 0)
  const spent = entries.filter((e) => e.points < 0).reduce((n, e) => n + Math.abs(e.points), 0)
  res.json({
    entries,
    totals: { count: entries.length, awarded, spent, balance: awarded - spent },
    note: 'سجل النقاط لكل الحسابات، للقراءة فقط. اللجنة مش بتشوف بلاغات ولا بيانات شخصية غير الاسم.',
  })
})

// ---------- لوحة المطوّر: حالة الموقع، طابور الدعم، وأرقام من قاعدة البيانات ----------

app.get('/api/dev/overview', auth, requireRole('dev'), (req, res) => {
  const fsMod = fs
  let dbSize = 0
  try { dbSize = fsMod.statSync(DB_PATH).size } catch { dbSize = 0 }

  const byRole = {}
  db.users.forEach((u) => { byRole[u.role] = (byRole[u.role] ?? 0) + 1 })
  const byStatus = {}
  db.reports.forEach((r) => { byStatus[r.status] = (byStatus[r.status] ?? 0) + 1 })
  const bySector = {}
  db.reports.forEach((r) => { bySector[r.sector] = (bySector[r.sector] ?? 0) + 1 })

  const openTickets = db.tickets.filter((t) => t.status !== 'closed').length
  const mem = process.memoryUsage()

  res.json({
    health: {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      node: process.version,
      memoryMB: Math.round(mem.rss / 1024 / 1024),
      dbSizeKB: Math.round(dbSize / 1024),
      sessions: Object.keys(db.sessions).length,
      demoMode: DEMO_MODE,
      aiKey: !!db.config?.aiKey,
      lastWrite: db.meta?.lastWrite ?? null,
      seededAt: db.meta?.seededAt ?? null,
      serverTime: new Date().toISOString(),
    },
    counts: {
      users: db.users.length,
      byRole,
      reports: db.reports.length,
      byStatus,
      bySector,
      transactions: db.transactions.length,
      tickets: db.tickets.length,
      openTickets,
      initiatives: db.initiatives.length,
      suggestions: db.suggestions.length,
      bills: db.bills.length,
      paidBills: db.receipts.length,
      notifications: db.notifications.length,
    },
    users: [...db.users]
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      .slice(0, 12)
      .map((u) => ({ id: u.id, name: u.name, role: u.role, governorate: u.governorate, createdAt: u.createdAt, verified: !!u.verified, twoFactor: !!u.twoFactor })),
    reports: [...db.reports]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10)
      .map((r) => ({ id: r.id, code: r.code, title: r.title, sector: r.sector, status: r.status, at: r.createdAt })),
    tickets: db.tickets
      .filter((t) => t.status !== 'closed')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((t) => ({ ...ticketFor(t, req.user), messages: t.messages.slice(-1) })),
    points: [...db.transactions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 15)
      .map((t) => ({
        id: t.id, at: t.createdAt, points: t.points, title: t.title,
        userName: db.users.find((u) => u.id === t.userId)?.name ?? 'حساب محذوف',
      })),
  })
})

// ---------- تأكيد رقم الموبايل برمز OTP ----------
// الكود 6 أرقام، بيتحفظ على السيرفر كـhash بس (مش نص صريح)، وصلاحيته 5 دقايق،
// و5 محاولات كحد أقصى. مفيش بوابة SMS متوصّلة في النسخة دي، فالكود بيظهر
// على الشاشة في وضع الديمو فقط (DEMO_LOGIN=1) وبطريقة واضحة إنه كود عرض.

const OTP_TTL_MS = 5 * 60 * 1000
const OTP_MAX_ATTEMPTS = 5
const OTP_COOLDOWN_MS = 60 * 1000
if (!db.otps) db.otps = {}

// بنحسب هاش للكود مربوط بالمستخدم، فمينفعش يتحقق كود اتحسب لحد تاني
const otpHash = (userId, code) =>
  crypto.createHash('sha256').update(`${userId}:${code}:${process.env.OTP_SECRET || 'lazem-demo'}`).digest('hex')

function clearOtp(userId) {
  if (db.otps[userId]) { delete db.otps[userId]; saveDb() }
}

// إصدار كود جديد (بيستخدمه التسجيل وتأكيد رقم الحساب)
function issueOtpCode(userId) {
  const existing = db.otps[userId]
  if (existing && Date.now() - existing.sentAt < OTP_COOLDOWN_MS) {
    const wait = Math.ceil((existing.sentAt + OTP_COOLDOWN_MS - Date.now()) / 1000)
    return { error: `استنى ${wait} ثانية قبل ما تطلب كود جديد.` }
  }
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0')
  db.otps[userId] = {
    hash: otpHash(userId, code),
    sentAt: Date.now(),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  }
  // الكود بيرجع للواجهة في وضع الديمو بس (مفيش بوابة SMS)
  return { demoCode: DEMO_MODE ? code : undefined }
}

// التحقق من الكود: صلاحية، حد محاولات، ومقارنة ثابتة الوقت
function consumeOtpCode(userId, code) {
  const entry = db.otps[userId]
  if (!entry || entry.expiresAt < Date.now()) {
    clearOtp(userId)
    return { ok: false, error: 'الكود انتهت صلاحيته، اطلب كود جديد.' }
  }
  if (entry.attempts >= OTP_MAX_ATTEMPTS) {
    clearOtp(userId)
    return { ok: false, status: 429, error: 'محاولات كتير على الكود، اطلب كود جديد.' }
  }
  const expected = Buffer.from(entry.hash, 'hex')
  const given = Buffer.from(otpHash(userId, code), 'hex')
  const ok = expected.length === given.length && crypto.timingSafeEqual(expected, given)
  if (!ok) {
    entry.attempts += 1
    saveDb()
    const left = OTP_MAX_ATTEMPTS - entry.attempts
    if (left <= 0) {
      clearOtp(userId)
      return { ok: false, status: 429, error: 'محاولات كتير على الكود، اطلب كود جديد.' }
    }
    const leftText = left === 1 ? 'محاولة واحدة' : left === 2 ? 'محاولتين' : `${left} محاولات`
    return { ok: false, error: `الكود غلط. فاضل ${leftText}.` }
  }
  clearOtp(userId)
  return { ok: true }
}

app.get('/api/verify/status', auth, (req, res) => {
  const pending = db.otps[req.user.id]
  const wait = pending ? Math.max(0, Math.ceil((pending.sentAt + OTP_COOLDOWN_MS - Date.now()) / 1000)) : 0
  res.json({
    verified: !!req.user.verified,
    verifiedAt: req.user.verifiedAt ?? null,
    phone: maskPhone(req.user.phone),
    pending: !!pending && pending.expiresAt > Date.now(),
    cooldownSeconds: wait,
    expiresInSeconds: pending ? Math.max(0, Math.ceil((pending.expiresAt - Date.now()) / 1000)) : 0,
    // السيرفر بيقول بصراحة إن مفيش SMS بيتبعت
    channel: 'demo-on-screen',
    note: 'مفيش بوابة SMS متوصّلة في النسخة دي. الكود بيظهر على الشاشة في وضع الديمو؛ في النسخة الحقيقية بيتبعت رسالة من مزوّد SMS متعاقد عليه.',
  })
})

app.post('/api/verify/request', writeLimiter, auth, (req, res) => {
  if (!/^01[0125]\d{8}$/.test(req.user.phone ?? '')) return res.status(400).json({ error: 'مفيش رقم موبايل مصري مسجل للحساب ده.' })
  if (req.user.verified) return res.status(400).json({ error: 'رقمك متأكد بالفعل.' })

  const issued = issueOtpCode(req.user.id)
  if (issued.error) return res.status(429).json({ error: issued.error })
  saveDb()

  res.json({
    sent: false, // مفيش رسالة اتبعتت فعلًا — بنقولها صريح
    channel: 'demo-on-screen',
    expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
    cooldownSeconds: Math.round(OTP_COOLDOWN_MS / 1000),
    maxAttempts: OTP_MAX_ATTEMPTS,
    phone: maskPhone(req.user.phone),
    // الكود بيرجع للفرونت في وضع الديمو بس، عشان يتعرض على الشاشة
    demoCode: issued.demoCode,
    message: 'مفيش رسالة SMS اتبعتت: النسخة دي مش موصّلة ببوابة إرسال. الكود ظاهر على الشاشة للتجربة.',
  })
})

app.post('/api/verify/confirm', writeLimiter, auth, (req, res) => {
  if (req.user.verified) return res.status(400).json({ error: 'رقمك متأكد بالفعل.' })

  const code = String(req.body?.code ?? '').trim()
  if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'اكتب الكود 6 أرقام.' })

  const result = consumeOtpCode(req.user.id, code)
  if (!result.ok) return res.status(result.status ?? 400).json({ error: result.error })

  req.user.verified = true
  req.user.verifiedAt = new Date().toISOString()
  notify(req.user.id, 'تم تأكيد رقمك', 'رقم موبايلك اتأكد. دلوقتي تقدر تستبدل نقاطك بفلوس أو خدمات.', 'account')
  saveDb()

  res.json({
    user: publicUser(req.user),
    message: 'رقمك اتأكد. استبدال النقاط اتفعّل.',
  })
})

app.get('/api/notifications', auth, (req, res) => {
  const notifications = db.notifications
    .filter((n) => n.userId === req.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((n) => ({ ...n, category: n.category || 'general' }))
  res.json({ notifications, unread: notifications.filter((n) => !n.read).length })
})

// مفتاح VAPID العام — المتصفح بيستخدمه عشان يسجّل نفسه
app.get('/api/push/key', auth, (req, res) => {
  const { publicKey } = ensureVapid()
  res.json({ publicKey })
})

// تسجيل جهاز للإشعارات — عنوان مزود معروف بس، ومربوط بالجلسة
app.post('/api/push/subscribe', writeLimiter, auth, (req, res) => {
  const sub = req.body?.subscription
  if (!sub || typeof sub.endpoint !== 'string') return res.status(400).json({ error: 'الاشتراك ناقص.' })
  if (!validPushEndpoint(sub.endpoint)) {
    return res.status(400).json({ error: 'عنوان الإشعارات مش من مزود معروف، مش هنبعتله.' })
  }
  if (!validPushKeys(sub.keys)) return res.status(400).json({ error: 'مفاتيح الإشعارات ناقصة أو غير صحيحة.' })
  const me = req.user
  me.pushSubscriptions = (me.pushSubscriptions ?? []).filter((s) => s.endpoint !== sub.endpoint)
  me.pushSubscriptions.push({
    endpoint: sub.endpoint,
    keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    sessionKey: req.sessionKey,
    addedAt: new Date().toISOString(),
  })
  if (me.pushSubscriptions.length > MAX_PUSH_SUBSCRIPTIONS) {
    me.pushSubscriptions = me.pushSubscriptions.slice(-MAX_PUSH_SUBSCRIPTIONS)
  }
  saveDb()
  res.json({ ok: true, devices: me.pushSubscriptions.length })
})

// تعليم إشعار واحد كمقروء
app.post('/api/notifications/:id/read', auth, (req, res) => {
  const item = db.notifications.find((n) => n.id === req.params.id && n.userId === req.user.id)
  if (!item) return res.status(404).json({ error: 'الإشعار مش موجود.' })
  item.read = true
  saveDb()
  res.json({ ok: true })
})

app.post('/api/notifications/read', auth, (req, res) => {
  db.notifications.filter((n) => n.userId === req.user.id).forEach((n) => { n.read = true })
  saveDb()
  res.json({ ok: true })
})

// إعادة ضبط الديمو — مقفولة افتراضيًا، ومحتاجة توكن في الهيدر كمان
if (DEMO_MODE) {
  app.post('/api/dev/reset', (req, res) => {
    const secret = process.env.DEMO_RESET_TOKEN
    if (!secret || req.get('x-demo-reset') !== secret) {
      return res.status(403).json({ error: 'مش مسموح.' })
    }
    resetDb()
    res.json({ ok: true })
  })
}

// JSON parsing errors may include raw text internally. Never log or echo request contents here.
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'الطلب أكبر من الحد المسموح.' })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'صيغة الطلب غير صحيحة.' })
  console.error('API request failed:', err.code ?? err.name ?? 'unknown')
  res.status(500).json({ error: 'حصل خطأ على السيرفر. جرّب تاني.' })
})

app.listen(PORT, () => {
  console.log(`لازم API شغال على http://localhost:${PORT}`)
})
