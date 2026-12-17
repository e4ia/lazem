// كل التعامل مع السيرفر في مكان واحد.
// الـ token بيتحفظ في localStorage وبيتبعت مع كل طلب في الهيدر.

import { t } from './i18n'

const BASE = '/api'

export type DemoRole = 'citizen' | 'staff' | 'police' | 'teacher' | 'student' | 'tourist' | 'dev' | 'support' | 'committee'
const TOKEN_KEY = 'lazem.token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getToken()
  const res = await fetch(BASE + path, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || t('حصل خطأ في الاتصال بالسيرفر')) as Error & { data?: unknown }
    if (data.code === 'REPORT_RESTRICTION' && data.restriction) {
      window.dispatchEvent(new CustomEvent('lazem:report-restriction', { detail: data.restriction }))
    }
    err.data = data // بعض الردود بتحتاج تفاصيل (زي طلب كود المصادقة الثنائية)
    throw err
  }
  return data as T
}

export const api = {
  dashboard: () => request<DashboardData>('/dashboard'),
  dashboardAction: (body: { kind: string; id?: string; language?: string }) =>
    request<{ ok: boolean; awarded?: number; language?: string }>('/dashboard/action', { method: 'POST', body }),

  authOptions: () => request<{ demo: boolean; touristEnrollment: boolean }>('/auth/options'),

  touristSignup: (body: TouristSignupInput) =>
    request<{ token: string; user: User }>('/auth/tourist/signup', { method: 'POST', body }),

  // التسجيل بقى على مرحلتين: طلب معلّق، وبعد كود الموبايل بتتفتح الجلسة
  signup: (body: { nationalId: string; phone: string; email: string; password: string; username: string }) =>
    request<SignupPending>('/auth/signup', { method: 'POST', body }),

  signupVerify: (body: { nationalId: string; code: string }) =>
    request<{ token: string; user: User }>('/auth/signup/verify', { method: 'POST', body }),

  signupResend: (body: { nationalId: string }) =>
    request<SignupPending>('/auth/signup/resend', { method: 'POST', body }),

  // البيانات الكاملة بعد تأكيد كلمة المرور
  identity: (password: string) =>
    request<{ nationalId: string; phone: string; email: string; note: string }>('/account/identity', { method: 'POST', body: { password } }),

  // كود الطالب / المعلم
  schoolLookup: (code: string) => request<SchoolLookup>(`/school/lookup?code=${encodeURIComponent(code)}`),

  // حساب موظف حكومي
  staffApplication: () => request<StaffApplicationData>('/staff/application'),
  applyForStaff: (body: { agencyId: string; employeeNumber: string; note?: string }) =>
    request<{ application: StaffApplication; message: string }>('/staff/application', { method: 'POST', body }),
  reviewStaffApplication: (id: string, action: 'approve' | 'reject', note?: string) =>
    request<{ application: StaffApplication; message: string }>(`/staff/applications/${id}/review`, { method: 'POST', body: { action, note } }),

  login: (body: { nationalId: string; password: string; code?: string; countryCode?: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body }),

  demo: (role: DemoRole, agencyId?: string) =>
    request<{ token: string; user: User }>('/auth/demo', { method: 'POST', body: { role, agencyId } }),

  logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),

  bootstrap: () => request<Bootstrap>('/bootstrap'),

  createReport: (body: {
    sector: string
    agencyId?: string
    category: string
    severity: string
    title: string
    description: string
    address: string
    lat: number | null
    lng: number | null
    photo: string | null
    helperAnswers?: CaseAnswer[]
  }) => request<{ report: Report }>('/reports', { method: 'POST', body }),

  staffReports: () => request<{ reports: Report[]; clusters: ReportCluster[]; sector: string; clusterMin: number }>('/staff/reports'),

  resolveCluster: (ids: string[], note?: string) =>
    request<{ resolved: number; awarded: number; total: number }>('/staff/clusters/resolve', { method: 'POST', body: { ids, note } }),

  areaStats: () => request<AreaStats>('/area-stats'),

  updateReport: (id: string, body: { action: 'accept' | 'resolve' | 'reject' | 'mark_quality'; note?: string; reason?: QualityReason }) =>
    request<{ report: Report; pointsAwarded: number }>(`/reports/${id}`, { method: 'PATCH', body }),

  redeem: (body: { optionId: string; points: number }) =>
    request<{ points: number; transaction: Tx; message: string }>('/wallet/redeem', { method: 'POST', body }),

  notifications: () => request<{ notifications: Notification[]; unread: number }>('/notifications'),

  markNotificationsRead: () => request<{ ok: true }>('/notifications/read', { method: 'POST' }),

  pushKey: () => request<{ publicKey: string }>('/push/key'),

  readNotification: (id: string) => request<{ ok: true }>(`/notifications/${id}/read`, { method: 'POST' }),

  profile: () => request<ProfileData>('/profile'),

  saveProfile: (body: { name?: string; bio?: string; avatar?: string | null }) =>
    request<{ user: User; message: string }>('/profile', { method: 'PATCH', body }),

  family: () => request<FamilyData>('/family'),

  linkFamily: (body: { method: 'code' | 'phone'; value: string; relation: string }) =>
    request<{ member: FamilyMember; message: string }>('/family/link', { method: 'POST', body }),

  respondFamily: (id: string, action: 'accept' | 'decline') =>
    request<{ member?: FamilyMember; removed?: boolean; message: string }>(`/family/${id}/respond`, { method: 'POST', body: { action } }),

  removeFamily: (id: string) => request<{ removed: boolean }>(`/family/${id}/remove`, { method: 'POST' }),

  settings: () => request<SettingsData>('/settings'),

  saveSettings: (body: Partial<Settings> & { aiKey?: string | null }) =>
    request<{ settings: Settings; message: string; ai: SettingsData['ai'] }>('/settings', { method: 'PATCH', body }),

  devices: () => request<{ devices: Device[] }>('/devices'),

  tourist: (country: string) => request<TouristData>(`/tourist?country=${country}`),

  initiatives: () => request<{ items: Initiative[]; rules: PointsRule[]; canReview: boolean; note: string }>('/initiatives'),

  createInitiative: (body: {
    title: string; place: string; description: string
    beforePhoto: string | null; afterPhoto: string | null
    videoName: string | null; videoSize: number | null
  }) => request<{ initiative: Initiative }>('/initiatives', { method: 'POST', body }),

  reviewInitiative: (id: string, action: 'approve' | 'reject') =>
    request<{ initiative: Initiative }>(`/initiatives/${id}/review`, { method: 'POST', body: { action } }),

  suggestions: () => request<{ items: Suggestion[]; mineCount: number }>('/suggestions'),

  createSuggestion: (body: { title: string; place: string; description: string; photo: string | null; sector?: string }) =>
    request<{ suggestion: Suggestion }>('/suggestions', { method: 'POST', body }),

  supportSuggestion: (id: string) =>
    request<{ suggestion: Suggestion }>(`/suggestions/${id}/support`, { method: 'POST' }),

  ration: () => request<RationData>('/ration'),

  bills: () => request<BillsData>('/bills'),

  payBill: (id: string) => request<{ receipt: Receipt; bill: Bill; message: string }>(`/bills/${id}/pay`, { method: 'POST' }),

  identify: (image: string) =>
    request<{ source: 'ai' | 'library' | 'ai-error'; landmarkId: string | null; matched: boolean }>(
      '/tourist/identify', { method: 'POST', body: { image } },
    ),

  signOutDevice: (id: string) =>
    request<{ removed: boolean; devices: Device[] }>(`/devices/${id}/signout`, { method: 'POST' }),

  verifyStatus: () => request<VerifyStatus>('/verify/status'),

  requestOtp: () => request<OtpRequest>('/verify/request', { method: 'POST' }),

  confirmOtp: (code: string) =>
    request<{ user: User; message: string }>('/verify/confirm', { method: 'POST', body: { code } }),

  // حسابي
  security: () => request<SecurityInfo>('/account/security'),
  exportData: () => request<Record<string, unknown>>('/account/export'),
  setup2fa: () => request<{ secret: string; otpauth: string; demoCode?: string; note: string }>('/account/2fa/setup', { method: 'POST' }),
  enable2fa: (code: string) => request<{ twoFactor: boolean; message: string }>('/account/2fa/enable', { method: 'POST', body: { code } }),
  disable2fa: (code: string) => request<{ twoFactor: boolean; message: string }>('/account/2fa/disable', { method: 'POST', body: { code } }),
  deleteAccount: (password: string, confirm: string) =>
    request<{ deleted: boolean; message: string }>('/account/delete', { method: 'POST', body: { password, confirm } }),

  // الدعم
  support: () => request<{ items: Ticket[]; staff: boolean }>('/support'),
  createTicket: (body: { subject: string; category: string; text: string }) =>
    request<{ ticket: Ticket; message: string }>('/support', { method: 'POST', body }),
  replyTicket: (id: string, text: string) =>
    request<{ ticket: Ticket }>(`/support/${id}/reply`, { method: 'POST', body: { text } }),
  closeTicket: (id: string) => request<{ ticket: Ticket }>(`/support/${id}/close`, { method: 'POST' }),

  // لجنة المراقبة
  committeePoints: () => request<CommitteePoints>('/committee/points'),

  // لوحة المطوّر
  devOverview: () => request<DevOverview>('/dev/overview'),
}

// ---------- الأنواع (Types) ----------

export type SignupPending = {
  pending: true
  phone: string
  expiresInSeconds: number
  maxAttempts: number
  cooldownSeconds: number
  channel: 'demo-on-screen' | 'sms'
  demoCode?: string
  message: string
}

// كود الطالب/المعلم: المدرسة والمستوى وإعلانات المدرسة بس
// (مفيش رقم قومي ولا تليفون ولا عنوان في الرد)
export type SchoolLookup = {
  found: true
  kind: 'student' | 'teacher'
  code: string
  /** الكود بتاع صاحب الحساب نفسه؟ الاسم بيظهر في الحالة دي بس */
  mine: boolean
  holder: string
  school: { code: string; name: string; stage: string; governorate: string; area: string }
  level: { label: string; className: string }
  notices: { id: string; title: string; body: string; at: string }[]
}

// طلب حساب موظف حكومي
export type StaffApplication = {
  id: string
  userId: string
  applicantName: string
  agencyId: string
  agencyName: string
  employeeNumber: string
  note: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  reviewedAt: string | null
  reviewNote: string
}

export type StaffApplicationData = {
  agencies: { id: string; name: string; sector: string }[]
  application: StaffApplication | null
  current: { role: string; agencyId: string | null; sector: string | null }
  canApply: boolean
  canReview: boolean
  pendingReview: StaffApplication[]
  note: string
}

// تأكيد رقم الموبايل برمز OTP
export type VerifyStatus = {
  verified: boolean
  verifiedAt: string | null
  phone: string
  pending: boolean
  cooldownSeconds: number
  expiresInSeconds: number
  channel: string
  note: string
}

export type OtpRequest = {
  sent: boolean
  channel: string
  expiresInSeconds: number
  cooldownSeconds: number
  maxAttempts: number
  phone: string
  demoCode?: string
  message: string
}

export type QualityReason = 'false' | 'not_priority' | 'self_service'
export type QualityThreshold = { count: number; title: string; summary: string }
export type QualityMark = {
  reason: QualityReason; label: string; title: string; guidance: string; steps: string[]; count: number;
  deducted: number; until: string | null; summary: string; complaintReview: boolean
}
export type ReportRestriction = QualityMark & { until: string; reportCode: string; next: QualityThreshold | null }
export type CaseAnswer = { id: string; text?: string }
export type TouristSignupInput = {
  nationalId: string; countryCode: string; username: string; password: string; passportPhoto: string; prototypeAcknowledged: boolean
}

export type User = {
  id: string
  name: string
  username: string
  nationalId: string
  countryCode?: string | null
  reportQuality?: { count: number; next: QualityThreshold | null; complaintReview: boolean }
  phone: string
  email: string
  role: 'citizen' | 'staff' | 'police' | 'teacher' | 'student' | 'tourist' | 'dev' | 'support' | 'committee'
  sector: string | null
  agencyId?: string | null
  governorate: string | null
  points: number
  avatar?: string | null
  bio?: string
  familyCode?: string | null
  isGuardian?: boolean
  createdAt?: string | null
  verified?: boolean
  verifiedAt?: string | null
  twoFactor?: boolean
  title?: string | null
  /** لغة الواجهة المحفوظة في الحساب (ar/en/fr) */
  language?: string
}

// مجموعة بلاغات على نفس المكان (٥ على الأقل) — بتتحسب مشكلة واحدة
export type ReportCluster = {
  id: string
  sector: string
  lat: number
  lng: number
  address: string
  count: number
  openCount: number
  reportIds: string[]
  titles: string[]
  firstAt: string
  lastAt: string
  radiusMeters: number
}

export type AreaStats = {
  governorate: string
  month: string
  resolvedThisMonth: number
  openInArea: number
  areaReports: number
  myReports: number
  myResolved: number
  badge: { id: string; name: string; need: number } | null
  next: { id: string; name: string; need: number } | null
  progress: number
  score: number
}

export type ReportStatus = 'review' | 'processing' | 'resolved' | 'rejected'

export type TimelineEntry = { status: ReportStatus; at: string; note: string }

export type Report = {
  /** لو البلاغ جزء من مجموعة على نفس المكان */
  cluster?: { id: string; count: number } | null
  /** اتقفل كمكرر ضمن مجموعة */
  duplicate?: boolean
  pointsAwarded?: number
  quality?: QualityMark
  caseHelper?: { verdict: 'self' | 'official'; steps: string[]; answers: CaseAnswer[] }
  id: string
  code: string
  userId: string
  sector: string
  agencyId?: string
  title: string
  description: string
  address: string
  lat: number | null
  lng: number | null
  photo: string | null
  status: ReportStatus
  points: number
  createdAt: string
  updatedAt: string
  timeline: TimelineEntry[]
  ownerName?: string
  ownerPhone?: string
}

export type Tx = { id: string; title: string; points: number; createdAt: string }

// نوع الإشعار بيحدد مفتاح الإعدادات اللي بيقفله، و'account' مالهاش مفتاح (تنبيهات أمان)
export type NotificationCategory = 'reports' | 'points' | 'family' | 'emergency' | 'support' | 'account' | 'general'

export type Notification = {
  id: string
  title: string
  body: string
  read: boolean
  createdAt: string
  category?: NotificationCategory
  /** قيم المتغيّرات في نص الإشعار — بنحطها في القالب المترجم */
  vars?: Record<string, string | number> | null
  /** صورة كبيرة تظهر جوه إشعار الموبايل */
  image?: string | null
  reportId?: string
}

export type Bootstrap = {
  user: User
  sectors: { id: string; name: string }[]
  emergency: { name: string; number: string }[]
  reports: Report[]
  transactions: Tx[]
  notifications: Notification[]
}

// ---------- الملف الشخصي ----------

export type ProfileData = { user: User; avatars: string[]; bioMax: number }

// ---------- العيلة ----------

export type FamilyMember = {
  id: string
  name: string
  relation: string
  // التليفون والموقع بييجوا فاضيين لحد ما الطرف التاني يوافق
  phone: string
  status: 'accepted' | 'pending'
  requestedBy: 'me' | 'them'
  avatar: string | null
  lat: number | null
  lng: number | null
  area: string
  lastSeenAt: string | null
  memberUserId: string | null
  createdAt: string
}

export type Grade = {
  id: string
  subject: string
  score: number
  max: number
  term: string
  source: 'school' | 'ministry'
  teacher: string
}

export type FamilyChild = {
  memberId: string
  name: string
  avatar: string | null
  school: string
  className: string
  term: string
  endorsedAt: string | null
  grades: Grade[]
}

export type FamilyData = {
  me: { name: string; avatar: string | null; familyCode: string; isGuardian: boolean; lat: number; lng: number; area: string }
  members: FamilyMember[]
  children: FamilyChild[]
  relations: string[]
}

// ---------- الإعدادات والأجهزة ----------

export type Settings = {
  animations: 'auto' | 'on' | 'off'
  splash: 'full' | 'short'
  notifications: { reports: boolean; points: boolean; family: boolean; emergency: boolean; support: boolean }
  language: 'ar' | 'en' | 'fr'
  governorate: string
  privacy: { location: 'family' | 'none'; showNameInReports: boolean }
}

export type SettingsData = {
  settings: Settings
  governorates: string[]
  version: string
  about: string
  // حالة مفتاح الذكاء الاصطناعي: متسطب ولا لأ ومصدره — المفتاح نفسه عمرو ما بيرجع للفرونت
  ai: { configured: boolean; source: 'stored' | 'gemini-env' | 'openai-env' | 'none' }
  canEditAiKey: boolean
}

export type Device = {
  id: string
  name: string
  type: 'phone' | 'tablet' | 'laptop'
  city: string
  lastActiveAt: string
  current: boolean
}

// ---------- مبادرات النظافة وجدول النقاط ----------

export type PointsRule = { id: string; title: string; points: number; note: string }

export type Initiative = {
  id: string
  title: string
  place: string
  area: string
  description: string
  beforePhoto: string | null
  afterPhoto: string | null
  videoName: string | null
  videoSize: number | null
  status: 'review' | 'approved' | 'rejected'
  points: number
  authorName: string
  mine: boolean
  createdAt: string
  reviewedAt: string | null
  demoPhotos?: boolean
}

// ---------- اقتراحات المواطنين ----------

export type Suggestion = {
  id: string
  title: string
  place: string
  area: string
  sector: string
  description: string
  photo: string | null
  supports: number
  status: 'open' | 'review' | 'approved'
  authorName: string
  mine: boolean
  supportedByMe: boolean
  createdAt: string
}

// ---------- البطاقة التموينية والفواتير ----------

export type RationCard = {
  cardNumber: string
  familySize: number
  office: string
  month: string
  points: number
  pointsQuota: number
  loavesLeft: number
  loavesQuota: number
  updatedAt: string
}

export type RationPurchase = { id: string; place: string; item: string; points: number; loaves: number; at: string }

export type RationData = {
  card: RationCard | null
  purchases: RationPurchase[]
  walletPoints: number
  convertRate: number
}

export type BillType = 'electricity' | 'gas' | 'water' | 'school'

export type Bill = {
  id: string
  type: BillType
  provider: string
  account: string
  amount: number
  period: string
  dueDate: string
  status: 'due' | 'paid'
  paidAt?: string
}

export type Receipt = {
  id: string
  billId: string
  type: BillType
  provider: string
  amount: number
  receiptNo: string
  at: string
  simulated: boolean
}

export type BillsData = {
  bills: Bill[]
  receipts: Receipt[]
  types: BillType[]
  simulated: boolean
  notice: string
}

// ---------- وضع السائح ----------

type ML = Record<string, string>

export type Landmark = {
  id: string
  photo: string
  lat: number
  lng: number
  city: ML
  name: ML
  period: ML
  builder: ML
  why: ML
  before: ML
  history: ML
}

export type TouristPlace = {
  id: string
  kind: 'restaurant' | 'hotel'
  name: ML
  city: ML
  tag: ML
  rating: number
  reviews: number
  price: number
  lat: number
  lng: number
}

export type TouristData = {
  landmarks: Landmark[]
  places: TouristPlace[]
  embassy: { country: ML; name: ML; address: ML; phone: string; lat: number; lng: number; hours: ML }
  origin: { country: ML; city: ML; hours: string; area: ML; note: ML }
  countries: { id: string; ar: string; en: string; fr: string }[]
  languages: { id: string; label: string; ready: boolean }[]
  stayPlans: { nights: number; title: ML; plan: ML }[]
}

// ---------- بيانات لوحات الأدوار ----------

export type PoliceReport = { id: string; title: string; address: string; area: string; at: string; status: string; level: string }
export type Assistance = { id: string; requestId: string; name: string; type: string; area: string; at: string; status: string }
export type Student = { id: string; name: string; code: string; points: number; pending: number; reason: string; level?: string }
export type ClassRoom = { id: string; name: string; students: number; roster: Student[] }
export type Place = { id: string; name: string; type: string; area: string; distanceKm: number; open: string; lat: number; lng: number }

export type DashboardData = {
  role: 'citizen' | 'staff' | 'police' | 'teacher' | 'student' | 'tourist'
  name: string
  sector: string | null
  station?: string
  rank?: string
  school?: string
  subject?: string
  class?: string
  schoolCode?: string
  studentCode?: string
  teacherCode?: string
  level?: { name: string; index: number; steps: string[]; next: string | null; toNext: number }
  country?: string
  language?: string
  points?: number
  stats?: Record<string, number>
  reports?: (Report | PoliceReport)[]
  assistance?: Assistance[]
  classes?: ClassRoom[]
  week?: { day: string; points: number }[]
  lastApproval?: { id: string; title: string; points: number; createdAt: string }
  announcement?: { id: string; school: string; title: string; body: string; at: string } | null
  places?: Place[]
  embassy?: { name: string; phone: string; address: string; hours: string }
}

export type SecurityInfo = {
  verified: boolean
  verifiedAt: string | null
  twoFactor: boolean
  phone: string
  note: string
}

export type TicketMessage = { id: string; from: 'user' | 'support'; authorName: string; text: string; at: string }

export type Ticket = {
  id: string
  userId: string
  subject: string
  category: string
  status: 'open' | 'answered' | 'closed'
  createdAt: string
  updatedAt: string
  messages: TicketMessage[]
  ownerName?: string
}

export type PointsEntry = { id: string; at: string; userName: string; role: string | null; title: string; points: number }

export type CommitteePoints = {
  entries: PointsEntry[]
  totals: { count: number; awarded: number; spent: number; balance: number }
  note: string
}

export type DevOverview = {
  health: {
    status: string; uptimeSeconds: number; node: string; memoryMB: number; dbSizeKB: number
    sessions: number; demoMode: boolean; aiKey: boolean; lastWrite: string | null
    seededAt: string | null; serverTime: string
  }
  counts: {
    users: number; byRole: Record<string, number>; reports: number; byStatus: Record<string, number>
    bySector: Record<string, number>; transactions: number; tickets: number; openTickets: number
    initiatives: number; suggestions: number; bills: number; paidBills: number; notifications: number
  }
  users: { id: string; name: string; role: string; governorate: string | null; createdAt: string | null; verified: boolean; twoFactor: boolean }[]
  reports: { id: string; code: string; title: string; sector: string; status: string; at: string }[]
  tickets: Ticket[]
  points: { id: string; at: string; points: number; title: string; userName: string }[]
}
