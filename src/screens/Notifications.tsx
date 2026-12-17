// صندوق الإشعارات: كل التنبيهات اللي جاتلك، مقسّمة باليوم، ومفلترة بالنوع.
// الإشعارات بتتولّد من السيرفر لما بلاغك يتغيّر أو الدعم يرد،
// ومفاتيح الإعدادات بتقفل النوع نفسه قبل ما يتسجل (مش بتخفيه بس).

import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { timeAgo, useApp } from '../store'
import { t } from '../i18n'
import type { Notification, NotificationCategory } from '../api'
import { permission, priorityOf, askPermission, subscribeToPush, PRIORITY_LABEL } from '../notify'
import { api } from '../api'

const FILTERS: { id: 'all' | NotificationCategory; label: string }[] = [
  { id: 'all', label: t('الكل') },
  { id: 'reports', label: t('البلاغات') },
  { id: 'points', label: t('النقاط') },
  { id: 'support', label: t('الدعم') },
  { id: 'family', label: t('العيلة') },
  { id: 'account', label: t('الأمان') },
]

const ICON: Record<string, string> = {
  reports: 'file',
  points: 'star',
  support: 'hands',
  family: 'user',
  emergency: 'alert',
  account: 'shield',
  general: 'bell',
}

function dayLabel(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((startOf(today) - startOf(date)) / 86400000)
  if (diffDays <= 0) return t('النهاردة')
  if (diffDays === 1) return t('امبارح')
  if (diffDays < 7) return t('آخر 7 أيام')
  return t('أقدم')
}

export function NotificationsScreen() {
  const { notifications, markAllRead, readNotification, refresh } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState<'all' | NotificationCategory>('all')
  const [perm, setPerm] = useState(permission())
  const [turningOn, setTurningOn] = useState(false)

  // تشغيل إشعارات الجهاز: إذن من المستخدم + تسجيل الاشتراك عشان الـ push
  async function enableDevice() {
    setTurningOn(true)
    try {
      const result = await askPermission()
      setPerm(result)
      if (result === 'granted') {
        const { publicKey } = await api.pushKey()
        await subscribeToPush(publicKey)
      }
    } finally {
      setTurningOn(false)
    }
  }

  // بنجيب آخر الإشعارات أول ما الشاشة تفتح (ممكن يكون جه حاجة والدعم رد)
  useEffect(() => {
    refresh().catch(() => { /* لو الشبكة قطعت بنكمل باللي في الذاكرة */ })
  }, [refresh])

  // لو جاي من زرار «تعلّم كمقروء» في إشعار الموبايل، بنعلّم الإشعار على طول
  useEffect(() => {
    const id = params.get('read')
    if (!id) return
    void readNotification(id).catch(() => {})
  }, [params, readNotification])

  const unread = notifications.filter((n) => !n.read).length

  // عدد الإشعارات في كل نوع — بيظهر على الشريحة نفسها
  const counts = useMemo(() => {
    const out: Record<string, number> = { all: notifications.length }
    for (const n of notifications) {
      const key = n.category ?? 'general'
      out[key] = (out[key] ?? 0) + 1
    }
    return out
  }, [notifications])

  const shown = useMemo(
    () => notifications.filter((n) => filter === 'all' || (n.category ?? 'general') === filter),
    [notifications, filter],
  )

  // التجميع باليوم بالترتيب
  const groups = useMemo(() => {
    const out: { label: string; items: Notification[] }[] = []
    for (const item of shown) {
      const label = dayLabel(item.createdAt)
      const last = out[out.length - 1]
      if (last && last.label === label) last.items.push(item)
      else out.push({ label, items: [item] })
    }
    return out
  }, [shown])

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader
        title={t('الإشعارات')}
        subtitle={unread ? t(t('عندك {n} إشعار مش مقروء'), { n: unread }) : t('كله مقروء')}
        onBack={() => navigate('/home')}
        action={
          unread > 0 ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { void markAllRead() }}>
              {t('علّم الكل مقروء')}
            </button>
          ) : undefined
        }
      />

      <main className="screen__body">
        {perm !== 'granted' && (
          <div className="device-banner">
            <span className="device-banner__icon"><Icon name="bell-ring" size={20} /></span>
            <div className="device-banner__text">
              <strong>{t('شغّل إشعارات الموبايل')}</strong>
              <p>{perm === 'denied'
                ? t('الإشعارات مرفوضة من إعدادات المتصفح. افتح إعدادات الموقع واسمح بالإشعارات.')
                : t('عشان الإشعار يظهر في شريط الموبايل نفسه، مش جوه التطبيق بس.')}</p>
            </div>
            {perm !== 'denied' && (
              <button type="button" className="btn btn--primary btn--sm" disabled={turningOn} onClick={() => { void enableDevice() }}>
                {turningOn ? t('بيتشغّل…') : t('شغّلها')}
              </button>
            )}
          </div>
        )}

        <div className="chips-row chips-row--scroll">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={'chip chip--filter' + (filter === f.id ? ' is-active' : '')}
              onClick={() => setFilter(f.id)}
            >
              {t(f.label)}
              {(counts[f.id] ?? 0) > 0 && <em className="chip__count">{counts[f.id]}</em>}
            </button>
          ))}
        </div>

        {groups.length === 0 && (
          <div className="empty-card">
            <Icon name="bell" size={28} />
            <strong>{t('مفيش إشعارات هنا')}</strong>
            <p>{t('أول ما بلاغك يتغيّر أو الدعم يرد عليك، الإشعار هيظهر هنا.')}</p>
          </div>
        )}

        {groups.map((group) => (
          <section className="section" key={group.label}>
            <div className="section__head"><h2 className="notif-day">{group.label}</h2></div>
            <div className="list">
              {group.items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={'notif-row notif-row--' + priorityOf(n.category) + (n.read ? '' : ' is-unread')}
                  onClick={() => { if (!n.read) void readNotification(n.id); if (n.reportId) navigate(`/reports/quality/${n.reportId}`) }}
                >
                  <span className={'notif-row__icon notif-row__icon--' + (n.category ?? 'general')}>
                    <Icon name={ICON[n.category ?? 'general'] ?? 'bell'} size={18} />
                  </span>
                  <span className="notif-row__text">
                    <strong>{t(n.title, n.vars ?? undefined)}</strong>
                    <p>{t(n.body, n.vars ?? undefined)}</p>
                    <small>{timeAgo(n.createdAt)}</small>
                  </span>
                  <span className="notif-row__side">
                    <span className={'prio prio--' + priorityOf(n.category)} title={t(PRIORITY_LABEL[priorityOf(n.category)])} />
                    {!n.read && <span className="notif-row__dot" aria-label={t('مش مقروء')} />}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}

        <div className="prio-legend">
          <span><i className="prio prio--normal" /> {t('عادي')}</span>
          <span><i className="prio prio--medium" /> {t('متوسط الأهمية')}</span>
          <span><i className="prio prio--high" /> {t('مهم')}</span>
          <small>{t('كل درجة ليها نغمة واهتزاز مختلف على الجهاز.')}</small>
        </div>

        <p className="footnote">
          {t('الإشعارات دي بتتظبط من الإعدادات — لو قفلت نوع، مش هيتسجل أصلاً.')}{' '}
          <button type="button" className="link-more" onClick={() => navigate('/settings')}>{t('الإعدادات')}</button>
        </p>
      </main>

      <BottomNav />
    </div>
  )
}
