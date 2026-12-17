import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { COUNTRY_CODES, DEMO_MODE } from './shared.js'
import { DB_PATH } from './db.js'

let fixtureKey
export function touristCredential(code, id) {
  if (!DEMO_MODE || typeof code !== 'string' || typeof id !== 'string') return null
  const countryCode = code.trim().toUpperCase()
  const normalized = id.trim().toUpperCase()
  if (!COUNTRY_CODES.has(countryCode) || countryCode === 'EG' || !/^[A-Z0-9](?:[A-Z0-9 -]{2,22})[A-Z0-9]$/.test(normalized)) return null
  // The prototype validates syntax, not the identity or a country's document numbering rules.
  const canonical = normalized.replace(/[ -]/g, '')
  if (canonical.length < 4 || canonical.length > 20) return null
  if (!fixtureKey) {
    const keyFile = path.join(path.dirname(DB_PATH), 'demo-identity.key')
    fs.mkdirSync(path.dirname(keyFile), { recursive: true, mode: 0o700 })
    try {
      fs.writeFileSync(keyFile, crypto.randomBytes(32), { mode: 0o600, flag: 'wx' })
    } catch (err) {
      if (err.code !== 'EEXIST') throw err
    }
    fixtureKey = fs.readFileSync(keyFile)
    if (fixtureKey.length !== 32) throw new Error('Invalid demo identity key')
  }
  const digest = crypto.createHmac('sha256', fixtureKey).update(`tourist\0${countryCode}\0${canonical}`).digest('hex')
  return { countryCode, digest }
}

const MAX_BYTES = 2 * 1024 * 1024
const MAX_PIXELS = 10_000_000
export async function validFixturePhoto(value) {
  if (typeof value !== 'string' || value.length > 4 * Math.ceil(MAX_BYTES / 3) + 40) return false
  const match = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
  if (!match) return false
  const bytes = Buffer.from(match[2], 'base64')
  if (!bytes.length || bytes.length > MAX_BYTES || bytes.toString('base64') !== match[2]) return false
  const format = match[1]
  const png = bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const jpg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (format === 'png' ? !png : !jpg) return false
  try {
    const image = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: 'warning' })
    const meta = await image.metadata()
    if (meta.format !== format || (meta.pages ?? 1) !== 1 || !meta.width || !meta.height || meta.width * meta.height > MAX_PIXELS) return false
    // Fully decode to validate; don't retain originals, metadata, or derived image bytes.
    await image.resize(32, 32, { fit: 'inside' }).jpeg().toBuffer()
    return true
  } catch {
    return false
  }
}
