// Web Push: السيرفر بيعمل طلب خارجي لعنوان بيجي من المتصفح، فالعنوان ده لازم يتحقق
// قبل أي إرسال. بنقبل HTTPS بس، ولأسماء مضيفين معروفة لمزوّدي الإشعارات،
// وممنوع أي IP أو منفذ مخصص أو مضيف داخلي (SSRF).

const PUSH_HOSTS = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'notify.windows.com',
  'push.apple.com',
  'web.push.apple.com',
]

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/

export function validPushEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length > 500) return false
  let url
  try { url = new URL(endpoint) } catch { return false }
  if (url.protocol !== 'https:') return false
  if (url.username || url.password) return false
  if (url.port && url.port !== '443') return false
  const host = url.hostname.toLowerCase()
  if (!host || IPV4.test(host) || host.includes(':') || host.startsWith('[')) return false
  if (!host.includes('.')) return false
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) return false
  return PUSH_HOSTS.some((allowed) => host === allowed || host.endsWith('.' + allowed))
}

// مفاتيح الاشتراك: p256dh (مفتاح عام ٦٥ بايت) و auth (١٦ بايت) — base64url
export function validPushKeys(keys) {
  if (!keys || typeof keys !== 'object') return false
  const { p256dh, auth } = keys
  if (typeof p256dh !== 'string' || typeof auth !== 'string') return false
  if (!/^[A-Za-z0-9_-]{80,120}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,40}$/.test(auth)) return false
  try {
    if (Buffer.from(p256dh, 'base64url').length !== 65) return false
    if (Buffer.from(auth, 'base64url').length !== 16) return false
  } catch {
    return false
  }
  return true
}

// اشتراك واحد لكل جلسة، وبحد أقصى ١٠ أجهزة للحساب
export const MAX_PUSH_SUBSCRIPTIONS = 10
