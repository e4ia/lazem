// حالة التطبيق: المستخدم، بلاغاته، نقاطه، إشعاراته — كلها بتيجي من السيرفر.
// أي إجراء (تسجيل، بلاغ، استبدال) بينادي API وبيحدّث الحالة بعدها.

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  api, getToken, setToken,
  type Bootstrap, type DemoRole, type Notification, type Report, type ReportCluster, type Tx, type User, type QualityReason, type CaseAnswer, type ReportRestriction, type TouristSignupInput, type SignupPending,
} from './api'
import { isLang, locale, setLangGlobal, t, type Lang } from './i18n'

type SignupInput = { nationalId: string; phone: string; email: string; password: string; username: string }

type AppState = {
  user: User | null
  points: number
  reports: Report[]
  transactions: Tx[]
  notifications: Notification[]
  booting: boolean
  staffReports: Report[]
  staffClusters: ReportCluster[]
  signIn: (nationalId: string, password: string, code?: string, countryCode?: string) => Promise<User>
  signUpTourist: (input: TouristSignupInput) => Promise<User>
  restriction: ReportRestriction | null
  dismissRestriction: () => void
  signUp: (input: SignupInput) => Promise<SignupPending>
  verifySignup: (nationalId: string, code: string) => Promise<void>
  demoLogin: (role: DemoRole, agencyId?: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  submitReport: (input: {
    sector: string; agencyId?: string; category: string; severity: string; title: string; description: string
    address: string; lat: number | null; lng: number | null; photo: string | null; helperAnswers?: CaseAnswer[]
  }) => Promise<Report>
  redeem: (optionId: string, points: number) => Promise<string>
  loadStaffQueue: () => Promise<void>
  staffUpdate: (id: string, action: 'accept' | 'resolve' | 'reject' | 'mark_quality', note?: string, reason?: QualityReason) => Promise<number>
  resolveCluster: (ids: string[]) => Promise<{ resolved: number; awarded: number }>
  markAllRead: () => Promise<void>
  readNotification: (id: string) => Promise<void>
  setLanguage: (lang: Lang) => Promise<void>
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [transactions, setTransactions] = useState<Tx[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [staffReports, setStaffReports] = useState<Report[]>([])
  const [staffClusters, setStaffClusters] = useState<ReportCluster[]>([])
  const [booting, setBooting] = useState(true)
  const [restriction, setRestriction] = useState<ReportRestriction | null>(null)

  const applyBootstrap = (data: Bootstrap) => {
    // لغة الحساب على السيرفر هي الأصل — بنطبّقها على الواجهة أول ما نعرفها
    if (isLang(data.user?.language)) setLangGlobal(data.user.language)
    setUser(data.user)
    setReports(data.reports)
    setTransactions(data.transactions)
    setNotifications(data.notifications)
  }

  const refresh = useCallback(async () => {
    const currentToken = getToken()
    const data = await api.bootstrap()
    if (currentToken && currentToken === getToken()) applyBootstrap(data)
  }, [])

  useEffect(() => {
    const block = (event: Event) => {
      setRestriction((event as CustomEvent<ReportRestriction>).detail)
      setToken(null)
      setUser(null)
      setReports([])
      setTransactions([])
      setNotifications([])
      setStaffReports([])
      setStaffClusters([])
    }
    window.addEventListener('lazem:report-restriction', block)
    return () => window.removeEventListener('lazem:report-restriction', block)
  }, [])

  useEffect(() => {
    if (!user?.id) return
    const check = () => { if (getToken()) void refresh().catch(() => {}) }
    const timer = window.setInterval(check, 60_000)
    window.addEventListener('focus', check)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', check) }
  }, [user?.id, refresh])

  // أول ما التطبيق يفتح: لو فيه token محفوظ بنجيب بيانات المستخدم
  useEffect(() => {
    if (!getToken()) {
      setBooting(false)
      return
    }
    api.bootstrap()
      .then(applyBootstrap)
      .catch(() => setToken(null))
      .finally(() => setBooting(false))
  }, [])

  async function signIn(nationalId: string, password: string, code?: string, countryCode?: string) {
    const { token, user } = await api.login({ nationalId, password, code, countryCode })
    setToken(token)
    await refresh()
    return user
  }

  async function signUpTourist(input: TouristSignupInput) {
    const { token, user } = await api.touristSignup(input)
    setToken(token)
    await refresh()
    return user
  }

  // التسجيل بقى على مرحلتين: الحساب بيتعمل معلّق، والجلسة بتتفتح بعد كود الموبايل
  async function signUp(input: SignupInput) {
    return api.signup(input)
  }

  async function verifySignup(nationalId: string, code: string) {
    const { token } = await api.signupVerify({ nationalId, code })
    setToken(token)
    await refresh()
  }

  async function demoLogin(role: DemoRole, agencyId?: string) {
    const { token } = await api.demo(role, agencyId)
    setStaffReports([])
    setStaffClusters([])
    setToken(token)
    await refresh()
  }

  async function signOut() {
    try { await api.logout() } catch { /* لو الجلسة انتهت أصلًا مش مشكلة */ }
    setToken(null)
    setUser(null)
    setReports([])
    setTransactions([])
    setNotifications([])
    setStaffReports([])
    setStaffClusters([])
  }

  async function submitReport(input: Parameters<AppState['submitReport']>[0]) {
    const { report } = await api.createReport(input)
    await refresh() // نجيب النقاط والإشعارات المحدثة
    return report
  }

  async function redeem(optionId: string, points: number) {
    const res = await api.redeem({ optionId, points })
    setUser((u) => (u ? { ...u, points: res.points } : u))
    setTransactions((prev) => [res.transaction, ...prev])
    return res.message
  }

  async function loadStaffQueue() {
    const { reports: queue, clusters } = await api.staffReports()
    setStaffReports(queue)
    setStaffClusters(clusters ?? [])
  }

  // حل مجموعة بلاغات كبلاغ واحد (النقاط مرة واحدة)
  async function resolveCluster(ids: string[]) {
    const res = await api.resolveCluster(ids)
    await loadStaffQueue()
    return res
  }

  async function staffUpdate(id: string, action: 'accept' | 'resolve' | 'reject' | 'mark_quality', note?: string, reason?: QualityReason) {
    const res = await api.updateReport(id, { action, note, reason })
    await loadStaffQueue()
    return res.pointsAwarded
  }

  async function markAllRead() {
    await api.markNotificationsRead()
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  async function readNotification(id: string) {
    await api.readNotification(id)
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  // تغيير لغة التطبيق: بيتطبّق فورًا على الواجهة وبيتحفظ في حساب المستخدم
  async function setLanguage(lang: Lang) {
    setLangGlobal(lang)
    try {
      await api.saveSettings({ language: lang })
    } catch { /* لو الشبكة قطعت، اللغة اتفعّلت على الجهاز على الأقل */ }
  }

  return (
    <AppContext.Provider
      value={{
        user,
        points: user?.points ?? 0,
        reports,
        transactions,
        notifications,
        booting,
        staffReports,
        staffClusters,
        signIn,
        signUpTourist,
        restriction,
        dismissRestriction: () => setRestriction(null),
        signUp,
        verifySignup,
        demoLogin,
        signOut,
        refresh,
        submitReport,
        redeem,
        loadStaffQueue,
        staffUpdate,
        resolveCluster,
        markAllRead,
        readNotification,
        setLanguage,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

// 1240 -> "1,240"
export function formatNum(n: number) {
  return n.toLocaleString('en-US')
}

// "2026-12-16T..." -> "16 ديسمبر 2026" (أو الشكل المناسب للغة الواجهة)
export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(locale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// "قبل 3 ساعات" — بترجع بلغة الواجهة
export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return t('الآن')
  if (mins < 60) return t('قبل {n} دقيقة', { n: mins })
  const hours = Math.round(mins / 60)
  if (hours < 24) return t('قبل {n} ساعة', { n: hours })
  const days = Math.round(hours / 24)
  return t('قبل {n} يوم', { n: days })
}
