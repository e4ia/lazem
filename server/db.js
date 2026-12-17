// تخزين بسيط في ملف JSON. كفاية جدًا للديمو، وسهل تشرحه للجنة:
// كل البيانات (مستخدمين، بلاغات، نقاط) محفوظة في server/data/db.json

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSeed } from './seed.js'
import { DEMO_MODE, ECONOMY } from './shared.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_FILE = path.join(process.env.LAZEM_DATA_DIR || path.join(__dirname, 'data'), DEMO_MODE ? 'demo-db.json' : 'db.json')
// مسار ملف البيانات — لوحة المطوّر بتقرأ حجمه
const DB_PATH = DB_FILE

let db

function emptyDb() {
  return {
    users: [], reports: [], transactions: [], notifications: [], securityReports: [], assistance: [],
    classes: [], places: [], embassy: null, announcements: [], family: [], grades: [], devices: [],
    ration: null, rationPurchases: [], bills: [], receipts: [], suggestions: [], initiatives: [], tickets: [],
    schools: [], staffApplications: [],
    sessions: {}, otps: {}, meta: { seededAt: null, economyVersion: 2 },
  }
}

function updatePendingRewards() {
  db.meta ??= { seededAt: null }
  if (db.meta.economyVersion === 2) return
  for (const report of db.reports) {
    if (!['review', 'processing'].includes(report.status)) continue
    report.points = Object.hasOwn(ECONOMY.report, report.severity) ? ECONOMY.report[report.severity] : ECONOMY.report.low
  }
  for (const item of db.initiatives || []) if (item.status === 'review') item.points = ECONOMY.cleanup
  db.meta.economyVersion = 2
  saveDb()
}

export { DB_PATH }

export function getDb() {
  if (db) return db
  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
    updatePendingRewards()
  } else {
    db = DEMO_MODE ? buildSeed() : emptyDb()
    saveDb()
  }
  return db
}

export function saveDb() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true, mode: 0o700 })
  if (db && db.meta) db.meta.lastWrite = new Date().toISOString()
  const temporary = `${DB_FILE}.tmp`
  fs.writeFileSync(temporary, JSON.stringify(db, null, 2), { mode: 0o600 })
  fs.renameSync(temporary, DB_FILE)
}

// إعادة ضبط البيانات التجريبية (زر "Reset" في README)
export function resetDb() {
  if (!DEMO_MODE) throw new Error('Demo mode is required')
  const fresh = buildSeed()
  const current = getDb()
  for (const key of Object.keys(current)) delete current[key]
  Object.assign(current, fresh)
  saveDb()
  return db
}
