// البحث: بنبحث في خدمات الحكومة، صفحات التطبيق، بلاغات المستخدم، والمعالم —
// كله من مكان واحد. البحث عربي فبسيط: بنشيل التشكيل ونوحّد الألف والياء قبل المقارنة.

import { EMERGENCY, LANDMARKS, MENU_GROUPS, SECTORS } from './data'
import type { Report } from './api'
import { t } from './i18n'

export type SearchResult = {
  id: string
  title: string
  meta: string
  icon: string
  to: string
  kind: 'service' | 'page' | 'report' | 'place' | 'emergency'
}

export type SearchGroup = { key: SearchResult['kind']; title: string; items: SearchResult[] }

// توحيد النص: نشيل التشكيل، ونوحّد أ/إ/آ → ا، ى → ي، ة → ه
export function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
}

function matches(haystack: string, needle: string) {
  return normalize(haystack).includes(needle)
}

// الصفحات المبنية فعلاً — القريب «قريبًا» بيودّي لشاشة الشرح
const PAGES: SearchResult[] = [
  { id: 'p-report', title: 'تقديم بلاغ', meta: 'بلاغ جديد للجهة المسؤولة', icon: 'file', to: '/report', kind: 'page' },
  { id: 'p-reports', title: 'بلاغاتي', meta: 'حالة كل بلاغ وتاريخه', icon: 'file', to: '/reports', kind: 'page' },
  { id: 'p-wallet', title: 'المحفظة والنقاط', meta: 'استبدال النقاط بكاش أو رغيف أو إنترنت', icon: 'wallet', to: '/wallet', kind: 'page' },
  { id: 'p-ration', title: 'البطاقة التموينية', meta: 'رصيد التموين والعيش', icon: 'bread', to: '/ration', kind: 'page' },
  { id: 'p-bills', title: 'الفواتير والمرافق', meta: 'كهربا، غاز، مياه، مصاريف مدرسة', icon: 'receipt', to: '/bills', kind: 'page' },
  { id: 'p-suggestions', title: 'اقتراحات المواطنين', meta: 'اقترح وادعم اقتراحات غيرك', icon: 'idea', to: '/suggestions', kind: 'page' },
  { id: 'p-initiatives', title: 'مبادرة النظافة', meta: 'صور قبل وبعد والنقاط', icon: 'sparkles', to: '/initiatives', kind: 'page' },
  { id: 'p-tourist', title: 'دليل السياحة', meta: 'معالم ومطاعم وفنادق مصر', icon: 'map', to: '/tourist', kind: 'page' },
  { id: 'p-family', title: 'عيلتي', meta: 'ربط العيلة ومكانهم', icon: 'hands', to: '/family', kind: 'page' },
  { id: 'p-privacy', title: 'سياسة الخصوصية', meta: 'إيه اللي بنجمعه عنك ومين بيشوفه', icon: 'lock', to: '/privacy', kind: 'page' },
  { id: 'p-terms', title: 'الشروط والأحكام', meta: 'شروط استخدام التطبيق', icon: 'file', to: '/terms', kind: 'page' },
  { id: 'p-agencies', title: 'دليل الجهات', meta: 'أرقام الجهات والخدمات في مصر', icon: 'phone', to: '/agencies', kind: 'page' },
  { id: 'p-ministries', title: 'مواقع الوزارات', meta: 'اللينك الرسمي لكل وزارة', icon: 'globe', to: '/ministries', kind: 'page' },
  { id: 'p-support', title: 'الدعم', meta: 'كلّم فريق الدعم', icon: 'hands', to: '/support', kind: 'page' },
  { id: 'p-notifications', title: 'الإشعارات', meta: 'كل التنبيهات في مكان واحد', icon: 'bell', to: '/notifications', kind: 'page' },
  { id: 'p-updates', title: 'تحديثات الموقع', meta: 'كل اللي اتغير في التطبيق', icon: 'sparkles', to: '/updates', kind: 'page' },
  { id: 'p-settings', title: 'الإعدادات', meta: 'اللغة، الوضع الليلي، الإشعارات، الخصوصية', icon: 'eye', to: '/settings', kind: 'page' },
  { id: 'p-security', title: 'أمان الحساب', meta: 'تنزيل بياناتي، المصادقة الثنائية، حذف الحساب', icon: 'lock', to: '/account/security', kind: 'page' },
  { id: 'p-verify', title: 'تأكيد رقم الموبايل', meta: 'مطلوب قبل استبدال النقاط', icon: 'shield', to: '/verify', kind: 'page' },
  { id: 'p-devices', title: 'أجهزتي', meta: 'الأجهزة الداخلة على حسابك', icon: 'laptop', to: '/settings/devices', kind: 'page' },
]

export function searchAll(query: string, reports: Report[]): SearchGroup[] {
  const needle = normalize(query)
  if (!needle) return []

  const services: SearchResult[] = SECTORS
    .filter((s) => matches(s.name, needle) || matches(s.desc, needle))
    .map((s) => ({
      id: 's-' + s.id,
      title: s.name,
      meta: s.desc,
      icon: s.icon,
      to: `/report?sector=${s.id}`,
      kind: 'service',
    }))

  // خدمات القائمة (المبنية وقريبًا)
  for (const group of MENU_GROUPS) {
    for (const item of group.items) {
      if (matches(item.title, needle) || matches(item.desc, needle)) {
        services.push({
          id: 'm-' + item.id,
          title: item.title,
          meta: item.desc,
          icon: item.icon,
          // نفس مسار القائمة: الشاشة الحقيقية لو مبنية، وإلا شاشة «قريبًا»
          to: item.to ?? `/soon/${item.id}`,
          kind: 'service',
        })
      }
    }
  }

  const pages = PAGES.filter((p) => matches(p.title, needle) || matches(p.meta, needle))

  const myReports: SearchResult[] = reports
    .filter((r) => matches(r.title, needle) || matches(r.code, needle) || matches(r.address ?? '', needle))
    .slice(0, 6)
    .map((r) => ({
      id: 'r-' + r.id,
      title: r.title,
      meta: t('{0} · {1}', { 0: r.code, 1: r.address || 'بدون عنوان' }),
      icon: 'file',
      to: '/reports',
      kind: 'report',
    }))

  const places: SearchResult[] = LANDMARKS
    .filter((l) => matches(l.name, needle))
    .slice(0, 6)
    .map((l, i) => ({
      id: 'l-' + i,
      title: l.name,
      meta: 'معلم على الخريطة',
      icon: 'pin',
      to: '/tourist',
      kind: 'place',
    }))

  const emergency: SearchResult[] = EMERGENCY
    .filter((e) => matches(e.name, needle) || e.number.includes(needle))
    .map((e) => ({
      id: 'e-' + e.serviceId,
      title: e.name,
      meta: t('اتصال مباشر · {0}', { 0: e.number }),
      icon: e.icon,
      to: `tel:${e.number}`,
      kind: 'emergency',
    }))

  const groups: SearchGroup[] = [
    { key: 'service', title: 'خدمات وجهات', items: services },
    { key: 'page', title: 'صفحات التطبيق', items: pages },
    { key: 'report', title: 'بلاغاتك', items: myReports },
    { key: 'place', title: 'معالم وميادين', items: places },
    { key: 'emergency', title: 'أرقام الطوارئ', items: emergency },
  ]
  return groups.filter((g) => g.items.length > 0)
}
