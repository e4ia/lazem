// تخزين بسيط في ملف JSON. كفاية جدًا للديمو، وسهل تشرحه للجنة:
// كل البيانات (مستخدمين، بلاغات، نقاط) محفوظة في server/data/db.json

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSeed } from './seed.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_FILE = path.join(__dirname, 'data', 'db.json')
// مسار ملف البيانات — لوحة المطوّر بتقرأ حجمه
const DB_PATH = DB_FILE

let db

export { DB_PATH }

export function getDb() {
  if (db) return db
  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
  } else {
    db = buildSeed()
    saveDb()
  }
  return db
}

export function saveDb() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true })
  if (db && db.meta) db.meta.lastWrite = new Date().toISOString()
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
}

// إعادة ضبط البيانات التجريبية (زر "Reset" في README)
export function resetDb() {
  db = buildSeed()
  saveDb()
  return db
}
