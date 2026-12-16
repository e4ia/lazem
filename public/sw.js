// service worker بسيط: بيستقبل الـ push من السيرفر وبيعرضه في شريط إشعارات الجهاز،
// ولما المستخدم يدوس عليه بيفتح التطبيق على صفحة الإشعارات.

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { title: 'لازم', body: '' } }
  const title = data.title || 'لازم'
  const options = {
    body: data.body || '',
    icon: '/icons/notif-192.png',
    badge: '/icons/badge-72.png',
    tag: data.tag || 'lazem',
    lang: data.lang || 'ar',
    dir: data.dir || 'rtl',
    vibrate: data.vibrate || [70],
    requireInteraction: !!data.requireInteraction,
    // الصورة الكبيرة (لو الإشعار له صورة) — زي مركز الإشعارات في الموبايل
    image: data.image || undefined,
    timestamp: data.timestamp || Date.now(),
    // نفس الوسم = الإشعارات بتتجمّع تحت اسم التطبيق
    renotify: false,
    actions: [{ action: 'mark-read', title: data.actionLabel || 'تعلّم كمقروء' }],
    data: { url: data.url || '/notifications', id: data.id || '' },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data || {}
  const id = data.id || ''
  // زرار «تعلّم كمقروء» بيفتح التطبيق على الإشعار نفسه ويعلمه مقروء
  const url = event.action === 'mark-read' && id
    ? '/notifications?read=' + encodeURIComponent(id)
    : (data.url || '/notifications')
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
