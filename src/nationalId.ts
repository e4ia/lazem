// قراءة الرقم القومي المصري (14 رقم).
// تركيب الرقم: قرن (2 أو 3) + سنة + شهر + يوم + محافظة (رقمين) + 4 أرقام + نوع + رقم تحقق
// الرقم الـ13 فردي = ذكر، زوجي = أنثى.

import { GOVERNORATES } from './data'
import fixtures from './shared/demo-identities.json'

export type IdInfo = {
  birth: string
  governorate: string
  gender: 'ذكر' | 'أنثى'
}

export function parseNationalId(id: string, demo = false): IdInfo | null {
  if (!/^[23]\d{13}$/.test(id)) return null

  const century = id[0] === '2' ? 1900 : 2000
  const year = century + Number(id.slice(1, 3))
  const month = Number(id.slice(3, 5))
  const day = Number(id.slice(5, 7))
  if (month < 1 || month > 12 || day < 1 || day > 31) return null

  const date = new Date(year, month - 1, day)
  if (date.getMonth() !== month - 1) return null // يوم مش موجود في الشهر ده

  const govCode = id.slice(7, 9)
  // Keep the public demo credentials unchanged; these synthetic IDs are not real identity records.
  const fixture = demo ? (fixtures as Record<string, Pick<IdInfo, 'governorate' | 'gender'>>)[id] : undefined
  const governorate = fixture?.governorate ?? GOVERNORATES[govCode] ?? 'غير معروفة'
  const gender = fixture?.gender ?? (Number(id[12]) % 2 === 1 ? 'ذكر' : 'أنثى')

  return {
    birth: date.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }),
    governorate,
    gender,
  }
}

export const isValidPhone = (phone: string) => /^01[0125]\d{8}$/.test(phone)
export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
export const isValidUsername = (username: string) => /^[a-zA-Z0-9_]{3,20}$/.test(username)
