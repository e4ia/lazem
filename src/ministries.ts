// مواقع الوزارات الرسمية: كل لينك هنا اتفتح واتأكدنا إنه بيفتح موقع الوزارة نفسها
// (العنوان على الصفحة كان اسم الوزارة) بتاريخ المراجعة اللي تحت.
// اللينكات بتفتح في تاب جديد، والتطبيق مش بيتحكم في محتواها.

import type { SectorId } from './data'

export type MinistryLink = {
  id: string
  /** اسم الوزارة زي ما بنكتبه في التطبيق */
  name: string
  /** الموقع الرسمي */
  url: string
  /** القطاع المرتبط في التطبيق — بنستخدم شعاره ولونه */
  sector?: SectorId
  /** أيقونة بديلة لو الوزارة مش قطاع في التطبيق */
  icon: string
}

/** تاريخ آخر مراجعة لكل اللينكات — بنكتبه على الشاشة نفسها */
export const MINISTRIES_CHECKED = '2026-12-16'

export const MINISTRIES: MinistryLink[] = [
  { id: 'local', name: 'التنمية المحلية', url: 'https://mld.gov.eg/ar', sector: 'local', icon: 'landmark' },
  { id: 'education', name: 'التربية والتعليم', url: 'https://moe.gov.eg/ar/', sector: 'education', icon: 'school' },
  { id: 'health', name: 'الصحة والسكان', url: 'https://www.mohp.gov.eg/', sector: 'health', icon: 'health' },
  { id: 'awqaf', name: 'الأوقاف', url: 'https://awkafonline.gov.eg/', sector: 'awqaf', icon: 'mosque' },
  { id: 'culture', name: 'الثقافة', url: 'http://www.moc.gov.eg/', sector: 'culture', icon: 'book' },
  { id: 'police', name: 'الداخلية', url: 'https://www.moi.gov.eg/', sector: 'police', icon: 'police' },
  { id: 'transport', name: 'النقل', url: 'https://www.mot.gov.eg/', sector: 'transport', icon: 'bus' },
  { id: 'supply', name: 'التموين والتجارة الداخلية', url: 'https://msit.gov.eg/', sector: 'supply', icon: 'bread' },
  { id: 'finance', name: 'المالية', url: 'https://www.mof.gov.eg/', icon: 'cash' },
  { id: 'foreign', name: 'الخارجية', url: 'https://www.mfa.gov.eg/', icon: 'globe' },
  { id: 'mcit', name: 'الاتصالات وتكنولوجيا المعلومات', url: 'https://www.mcit.gov.eg/', icon: 'laptop' },
]

/** اللينك اللي بيتعرض تحت الاسم: الدومين بس، من غير https و www */
export function domainOf(url: string) {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
}
