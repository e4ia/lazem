// الوضع الليلي: بنغيّر مجموعة الألوان كلها من مكان واحد (data-theme على <html>)
// والـ CSS بيبدّل متغيّرات التصميم، فمفيش لون متكرر في الكود.
// تلات اختيارات: نهاري، ليلي، أو زي إعدادات الجهاز.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type ThemeMode = 'light' | 'dark' | 'auto'

const THEME_KEY = 'lazem.theme'

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'auto'
}

function readMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (isThemeMode(saved)) return saved
  } catch { /* التخزين مقفول */ }
  return 'auto'
}

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false
}

/** بتطبّق الوضع على الصفحة نفسها (اللون، وشريط الحالة على الموبايل) */
export function applyTheme(mode: ThemeMode) {
  const dark = mode === 'dark' || (mode === 'auto' && systemPrefersDark())
  const root = document.documentElement
  root.dataset.theme = dark ? 'dark' : 'light'
  root.style.colorScheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0D1726' : '#0C1C35')
}

type Ctx = { mode: ThemeMode; dark: boolean; setMode: (mode: ThemeMode) => void; toggle: () => void }

const ThemeContext = createContext<Ctx>({ mode: 'auto', dark: false, setMode: () => {}, toggle: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(readMode)
  const [dark, setDark] = useState(() => mode === 'dark' || (mode === 'auto' && systemPrefersDark()))

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next)
    try { localStorage.setItem(THEME_KEY, next) } catch { /* مش مشكلة */ }
    applyTheme(next)
    setDark(next === 'dark' || (next === 'auto' && systemPrefersDark()))
  }, [])

  const toggle = useCallback(() => {
    setMode(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
  }, [setMode])

  useEffect(() => {
    applyTheme(mode)
    // في وضع «زي الجهاز» بنتابع تغيير إعداد الجهاز
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return
    const onChange = () => {
      if (mode !== 'auto') return
      applyTheme('auto')
      setDark(media.matches)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode])

  const value = useMemo<Ctx>(() => ({ mode, dark, setMode, toggle }), [mode, dark, setMode, toggle])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
