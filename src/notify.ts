// إشعارات الجهاز: بنستخدم Web Notifications + Service Worker عشان الإشعار يظهر
// في شريط إشعارات الموبايل نفسه، مش جوه التطبيق بس.
//
// الأصوات: مفيش طريقة نحدد بيها نغمة مخصّصة لإشعار النظام — النظام هو اللي بيشغّل
// صوته. اللي بنعمله: نغمة مختلفة جوه التطبيق لكل درجة أهمية (WebAudio)،
// واهتزاز مختلف + requireInteraction للإشعارات المهمة.
//
// الأهمية بالألوان: عادي = لون النوع، متوسط = أصفر، مهم = أحمر.

import { getLang, t } from './i18n'

export type Priority = 'normal' | 'medium' | 'high'

const PRIORITY_BY_CATEGORY: Record<string, Priority> = {
  account: 'high',
  emergency: 'high',
  reports: 'medium',
  support: 'medium',
  points: 'normal',
  family: 'normal',
  general: 'normal',
}

export function priorityOf(category?: string): Priority {
  return PRIORITY_BY_CATEGORY[category ?? 'general'] ?? 'normal'
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  normal: 'عادي',
  medium: 'متوسط الأهمية',
  high: 'مهم',
}

const SW_PATH = '/sw.js'
const LAST_SEEN_KEY = 'lazem.notif.lastSeen'

export function supportsDeviceNotifications() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator
}

export function permission(): NotificationPermission | 'unsupported' {
  if (!supportsDeviceNotifications()) return 'unsupported'
  return Notification.permission
}

let swReady: Promise<ServiceWorkerRegistration | null> | null = null

/** بنسجّل الـ service worker مرة واحدة (هو اللي بيظهر الإشعارات) */
export function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!supportsDeviceNotifications()) return Promise.resolve(null)
  if (!swReady) {
    swReady = navigator.serviceWorker
      .register(SW_PATH)
      .then(() => navigator.serviceWorker.ready)
      .catch(() => null)
  }
  return swReady
}

/** طلب إذن الإشعارات من المستخدم — لازم يبقى من ضغطة زرار */
export async function askPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!supportsDeviceNotifications()) return 'unsupported'
  const result = await Notification.requestPermission()
  if (result === 'granted') await registerServiceWorker()
  return result
}

// ---------- الأصوات ----------

let audio: AudioContext | null = null

function tone(ctx: AudioContext, freq: number, at: number, length = 0.16, gain = 0.08) {
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  amp.gain.setValueAtTime(0, ctx.currentTime + at)
  amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + at + 0.02)
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + length)
  osc.connect(amp).connect(ctx.destination)
  osc.start(ctx.currentTime + at)
  osc.stop(ctx.currentTime + at + length + 0.02)
}

/** نغمة قصيرة مختلفة لكل درجة أهمية */
export function playChime(priority: Priority) {
  try {
    audio = audio ?? new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    if (priority === 'high') {
      tone(audio, 880, 0); tone(audio, 880, 0.18); tone(audio, 660, 0.36, 0.22)
    } else if (priority === 'medium') {
      tone(audio, 740, 0); tone(audio, 588, 0.14, 0.2)
    } else {
      tone(audio, 660, 0, 0.14, 0.06)
    }
  } catch { /* المتصفح مش بيسمح بالصوت قبل تفاعل */ }
}

// ---------- إظهار الإشعار على الجهاز ----------

const VIBRATE: Record<Priority, number[]> = {
  normal: [70],
  medium: [60, 60, 60],
  high: [130, 70, 130, 70, 130],
}

export async function showOnDevice(input: {
  title: string
  body: string
  priority: Priority
  id: string
  url?: string
  /** صورة كبيرة جوه الإشعار (لو الإشعار له صورة) */
  image?: string | null
}) {
  if (!supportsDeviceNotifications() || Notification.permission !== 'granted') return false
  const reg = await registerServiceWorker()
  if (!reg) return false
  // vibrate مش في أنواع TypeScript القياسية بس المتصفحات بتدعمها
  // image و actions و renotify مش كلها في أنواع TypeScript القياسية بس المتصفحات بتدعمها
  const options: NotificationOptions & {
    vibrate?: number[]
    image?: string
    renotify?: boolean
    actions?: { action: string; title: string }[]
    timestamp?: number
  } = {
    body: input.body,
    icon: '/icons/notif-192.png',
    badge: '/icons/badge-72.png',
    tag: 'lazem-' + input.id,
    lang: getLang(),
    dir: getLang() === 'ar' ? 'rtl' : 'ltr',
    vibrate: VIBRATE[input.priority],
    requireInteraction: input.priority === 'high',
    silent: false,
    image: input.image ?? undefined,
    timestamp: Date.now(),
    renotify: false,
    actions: [{ action: 'mark-read', title: t('تعلّم كمقروء') }],
    data: { url: input.url ?? '/notifications', priority: input.priority, id: input.id },
  }
  await reg.showNotification(input.title, options)
  return true
}

// ---------- متابعة الجديد ----------

export function lastSeenIds(): string[] {
  try { return JSON.parse(localStorage.getItem(LAST_SEEN_KEY) ?? '[]') as string[] } catch { return [] }
}

export function rememberSeen(ids: string[]) {
  try { localStorage.setItem(LAST_SEEN_KEY, JSON.stringify(ids.slice(-60))) } catch { /* مش مشكلة */ }
}

// ---------- Web Push (إشعار والتطبيق مقفول) ----------

function base64ToBytes(base64: string) {
  const raw = atob(base64.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

/** بيسجّل الجهاز عند السيرفر عشان يبعت له push والتطبيق مقفول */
export async function subscribeToPush(publicKey: string): Promise<boolean> {
  const reg = await registerServiceWorker()
  if (!reg || !('pushManager' in reg)) return false
  try {
    const existing = await reg.pushManager.getSubscription()
    const sub = existing ?? await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64ToBytes(publicKey),
    })
    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    })
    return res.ok
  } catch {
    return false
  }
}
