// أسرار الحساب (سر المصادقة الثنائية ومفتاح مزوّد الذكاء الاصطناعي) مش بتتخزن نص صريح
// في ملف البيانات. بنشفّرها AES-256-GCM بمفتاح من متغير البيئة LAZEM_SECRET،
// ولو مش موجود بنولّد ملف مفتاح محلي بصلاحية 0600 جوه مجلد البيانات.

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { DB_PATH } from './db.js'

let cachedKey = null

function loadKey() {
  if (cachedKey) return cachedKey
  const fromEnv = process.env.LAZEM_SECRET
  if (typeof fromEnv === 'string' && fromEnv.length >= 32) {
    cachedKey = crypto.createHash('sha256').update(fromEnv, 'utf8').digest()
    return cachedKey
  }
  const dir = path.dirname(DB_PATH)
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = path.join(dir, 'secret.key')
  try {
    fs.writeFileSync(file, crypto.randomBytes(32), { mode: 0o600, flag: 'wx' })
  } catch (err) {
    if (err.code !== 'EEXIST') throw err
  }
  const key = fs.readFileSync(file)
  if (key.length !== 32) throw new Error('Invalid secret key file')
  cachedKey = key
  return cachedKey
}

export function encryptSecret(plain) {
  if (plain == null || plain === '') return null
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', loadKey(), iv)
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`
}

// القيم القديمة (نص صريح) بتتقري زي ما هي، وبتتشفر أول مرة تتكتب تاني
export function decryptSecret(blob) {
  if (blob == null || blob === '') return null
  const text = String(blob)
  if (!text.startsWith('v1:')) return text
  const [, ivB64, tagB64, dataB64] = text.split(':')
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', loadKey(), Buffer.from(ivB64, 'base64'))
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
    return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}
