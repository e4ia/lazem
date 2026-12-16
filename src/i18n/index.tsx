// الترجمة: قاموس واحد لكل لغة، ومفتاح الترجمة هو النص العربي نفسه.
// ليه؟ عشان الكود يفضل مقروء بالعربي زي ما هو، وأي نص لسه مش مترجم يرجع عربي
// بدل ما يظهر مفتاح غريب زي "home.title" للمستخدم.
//
// عشان تضيف لغة جديدة: ملف قاموس جديد في الفولدر ده وسطر في LANGS و DICTS.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { en } from './en'
import { fr } from './fr'

export type Lang = 'ar' | 'en' | 'fr'

export const LANGS: { id: Lang; label: string }[] = [
  { id: 'ar', label: 'العربية' },
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
]

type Dict = Record<string, string>

// العربي هو الأصل، فقواميسه فاضية و t() بترجع النص زي ما هو
const DICTS: Record<Lang, Dict> = { ar: {}, en, fr }

// تنسيق التواريخ والأرقام لكل لغة
const LOCALES: Record<Lang, string> = { ar: 'ar-EG-u-nu-latn', en: 'en-GB', fr: 'fr-FR' }

const LANG_KEY = 'lazem.ui.lang'

export function isLang(value: unknown): value is Lang {
  return value === 'ar' || value === 'en' || value === 'fr'
}

function readLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (isLang(saved)) return saved
  } catch { /* التخزين مقفول */ }
  return 'ar'
}

// اللغة الحالية في متغير على مستوى الموديول عشان t() تشتغل بره React كمان
// (زي تنسيق التواريخ في store.tsx)
let currentLang: Lang = readLang()

export function getLang(): Lang {
  return currentLang
}

export function locale(): string {
  return LOCALES[currentLang]
}

export function dirOf(lang: Lang): 'rtl' | 'ltr' {
  return lang === 'ar' ? 'rtl' : 'ltr'
}

/** t('نص عربي') — بترجع النص بلغة الواجهة، و{اسم} بتتحول لقيمة من vars */
export function t(text: string, vars?: Record<string, string | number>): string {
  const dict = DICTS[currentLang]
  let out = (dict && dict[text]) || text
  if (vars) {
    for (const key of Object.keys(vars)) {
      out = out.split('{' + key + '}').join(String(vars[key]))
    }
  }
  return out
}

// نص متعدد اللغات جاي من السيرفر (زي محتوى المعالم) — بيرجع اللغة المطلوبة أو الإنجليزي
export function pick(field: Record<string, string> | undefined, lang: Lang = currentLang) {
  if (!field) return ''
  return field[lang] ?? field.en ?? field.ar ?? ''
}

function applyLang(lang: Lang) {
  currentLang = lang
  try { localStorage.setItem(LANG_KEY, lang) } catch { /* مش مشكلة */ }
  const root = document.documentElement
  root.lang = lang
  root.dir = dirOf(lang)
}

/** تغيير اللغة من أي مكان (مش من كومبوننت) */
export function setLangGlobal(lang: Lang) {
  applyLang(lang)
  window.dispatchEvent(new CustomEvent('lazem:lang', { detail: lang }))
}

type Ctx = {
  lang: Lang
  setLang: (lang: Lang) => void
  dir: 'rtl' | 'ltr'
  rtl: boolean
  locale: string
}

const I18nContext = createContext<Ctx>({
  lang: currentLang,
  setLang: () => {},
  dir: dirOf(currentLang),
  rtl: currentLang === 'ar',
  locale: locale(),
})

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(currentLang)

  const setLang = useCallback((next: Lang) => {
    applyLang(next)
    setLangState(next)
  }, [])

  // أول تحميل: نطبّق اللغة المحفوظة على الصفحة
  useEffect(() => {
    applyLang(currentLang)
    const onChange = (e: Event) => {
      const next = (e as CustomEvent).detail
      if (isLang(next)) setLangState(next)
    }
    window.addEventListener('lazem:lang', onChange)
    return () => window.removeEventListener('lazem:lang', onChange)
  }, [])

  const value = useMemo<Ctx>(() => ({
    lang,
    setLang,
    dir: dirOf(lang),
    rtl: lang === 'ar',
    locale: LOCALES[lang],
  }), [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}

/** للشاشات: const { t, lang, setLang } = useI18n() — وده اختصار لو مش محتاج اللغة */
export function useT() {
  useI18n() // بنقرا الكونтекست عشان الكومبوننت يتعاد رسمه لما اللغة تتغير
  return t
}
