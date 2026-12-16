// متابعة الإشعارات على الجهاز: بنسأل السيرفر كل نص دقيقة عن أي إشعار جديد،
// ولو فيه جديد بنظهره في شريط إشعارات الموبايل نفسه (Service Worker) + نغمة.
// ده شغال طول ما التطبيق مفتوح أو في الخلفية. والتطبيق مقفول خالص بيدخل
// الـ Web Push اللي السيرفر بيبعته للاشتراك المسجّل.

import { useEffect, useRef } from 'react'
import { api } from '../api'
import { useApp } from '../store'
import { t } from '../i18n'
import {
  lastSeenIds, permission, playChime, priorityOf, rememberSeen, showOnDevice,
} from '../notify'

const POLL_MS = 60_000

export function DeviceNotifier() {
  const { user } = useApp()
  const busy = useRef(false)

  useEffect(() => {
    if (!user) return
    // أول مرة بنحفظ اللي موجود، عشان مانزعّجش المستخدم بإشعارات قديمة
    if (!lastSeenIds().length) {
      api.notifications().then((r) => rememberSeen(r.notifications.map((n) => n.id))).catch(() => {})
    }

    let stopped = false
    async function tick() {
      if (busy.current || stopped || document.visibilityState === 'hidden' && false) return
      busy.current = true
      try {
        const { notifications } = await api.notifications()
        const seen = new Set(lastSeenIds())
        const fresh = notifications.filter((n) => !seen.has(n.id))
        if (fresh.length) {
          for (const n of fresh.slice(0, 3)) {
            const priority = priorityOf(n.category)
            const title = t(n.title, n.vars ?? undefined)
            const body = t(n.body, n.vars ?? undefined)
            if (permission() === 'granted') {
              await showOnDevice({ id: n.id, title, body, priority, image: n.image, url: '/notifications' })
            }
            playChime(priority)
          }
          rememberSeen(notifications.map((n) => n.id))
        }
      } catch { /* الشبكة قطعت — بنحاول في الدورة الجاية */ }
      busy.current = false
    }

    const timer = window.setInterval(tick, POLL_MS)
    const onVisible = () => { if (document.visibilityState === 'visible') void tick() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [user])

  return null
}
