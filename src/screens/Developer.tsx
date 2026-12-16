// لوحة المطوّر: حالة السيرفر، أرقام حقيقية من قاعدة البيانات، طابور الدعم، وسجل النقاط.
// كل رقم في الشاشة جاي من /api/dev/overview — مفيش أرقام للديكور.

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { api, type DevOverview } from '../api'
import { formatNum, timeAgo, useApp } from '../store'
import { SECTORS, STATUS_LABEL } from '../data'

const ROLE_LABEL: Record<string, string> = {
  citizen: 'مواطن', staff: 'موظف', police: 'شرطي', teacher: 'مدرس', student: 'طالب',
  tourist: 'سائح', dev: 'مطوّر', support: 'دعم', committee: 'لجنة مراقبة',
}

const uptime = (s: number) => {
  if (s < 60) return `${s} ثانية`
  if (s < 3600) return `${Math.floor(s / 60)} دقيقة`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h} ساعة${m ? ` و${m} دقيقة` : ''}`
}

export function DeveloperScreen() {
  const { user, signOut } = useApp()
  const navigate = useNavigate()
  const [data, setData] = useState<DevOverview | null>(null)
  const [error, setError] = useState('')

  const load = () => api.devOverview().then(setData).catch((e: Error) => setError(e.message))

  useEffect(() => {
    load()
    const timer = setInterval(load, 15000) // تحديث كل ربع دقيقة — الشاشة بتتابع سيرفر شغال
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="screen dash dash--dev">
      <header className="dash-head dash-head--dev">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="laptop" size={20} /></span>
          <div className="dash-head__id">
            <strong>{user?.name}</strong>
            <span>مسؤول المنصة · لوحة المطوّر</span>
          </div>
          <button type="button" className="icon-btn icon-btn--glass" aria-label="الرئيسية" onClick={() => navigate('/home')}>
            <Icon name="home" size={18} />
          </button>
        </div>
        <div className="dash-stats dash-stats--4">
          <div><strong>{data ? (data.health.status === 'ok' ? 'شغال' : 'مشكلة') : '…'}</strong><span>حالة الـ API</span></div>
          <div><strong>{data ? formatNum(data.counts.users) : '…'}</strong><span>حساب</span></div>
          <div><strong>{data ? formatNum(data.counts.reports) : '…'}</strong><span>بلاغ</span></div>
          <div><strong>{data ? formatNum(data.counts.openTickets) : '…'}</strong><span>تذكرة مفتوحة</span></div>
        </div>
      </header>

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {!data && !error && <p className="empty">بنقرأ حالة السيرفر…</p>}

        {data && (
          <>
            {/* حالة الموقع */}
            <section className="section">
              <div className="section__head">
                <h2>حالة الموقع</h2>
                <span className="section__hint">بتتحدث كل 15 ثانية</span>
              </div>
              <div className="dev-health">
                <div className="dev-health__item">
                  <span className="dev-health__label">وقت التشغيل</span>
                  <strong>{uptime(data.health.uptimeSeconds)}</strong>
                </div>
                <div className="dev-health__item">
                  <span className="dev-health__label">الذاكرة</span>
                  <strong>{data.health.memoryMB} ميجا</strong>
                </div>
                <div className="dev-health__item">
                  <span className="dev-health__label">حجم قاعدة البيانات</span>
                  <strong>{formatNum(data.health.dbSizeKB)} كيلو</strong>
                </div>
                <div className="dev-health__item">
                  <span className="dev-health__label">جلسات مفتوحة</span>
                  <strong>{formatNum(data.health.sessions)}</strong>
                </div>
                <div className="dev-health__item">
                  <span className="dev-health__label">Node</span>
                  <strong dir="ltr">{data.health.node}</strong>
                </div>
                <div className="dev-health__item">
                  <span className="dev-health__label">وضع الديمو</span>
                  <strong>{data.health.demoMode ? 'مفعّل' : 'مقفول'}</strong>
                </div>
                <div className="dev-health__item">
                  <span className="dev-health__label">مفتاح الذكاء الاصطناعي</span>
                  <strong>{data.health.aiKey ? 'متسطب' : 'مش متسطب'}</strong>
                </div>
                <div className="dev-health__item">
                  <span className="dev-health__label">آخر كتابة على البيانات</span>
                  <strong>{data.health.lastWrite ? timeAgo(data.health.lastWrite) : '—'}</strong>
                </div>
              </div>
            </section>

            {/* أرقام من قاعدة البيانات */}
            <section className="section">
              <div className="section__head"><h2>أرقام من قاعدة البيانات</h2></div>
              <div className="dev-grid">
                <div className="dev-card">
                  <span className="dev-card__title">الحسابات بالأدوار</span>
                  {Object.entries(data.counts.byRole).map(([role, n]) => (
                    <div className="dev-row" key={role}>
                      <span>{ROLE_LABEL[role] ?? role}</span>
                      <strong>{formatNum(n)}</strong>
                    </div>
                  ))}
                </div>
                <div className="dev-card">
                  <span className="dev-card__title">البلاغات بالحالة</span>
                  {Object.entries(data.counts.byStatus).map(([status, n]) => (
                    <div className="dev-row" key={status}>
                      <span>{STATUS_LABEL[status] ?? status}</span>
                      <strong>{formatNum(n)}</strong>
                    </div>
                  ))}
                  <div className="dev-row dev-row--sum">
                    <span>إجمالي</span>
                    <strong>{formatNum(data.counts.reports)}</strong>
                  </div>
                </div>
                <div className="dev-card">
                  <span className="dev-card__title">البلاغات بالقطاع</span>
                  {Object.entries(data.counts.bySector).map(([sector, n]) => (
                    <div className="dev-row" key={sector}>
                      <span>{SECTORS.find((s) => s.id === sector)?.name ?? sector}</span>
                      <strong>{formatNum(n)}</strong>
                    </div>
                  ))}
                </div>
                <div className="dev-card">
                  <span className="dev-card__title">باقي الجداول</span>
                  <div className="dev-row"><span>حركات النقاط</span><strong>{formatNum(data.counts.transactions)}</strong></div>
                  <div className="dev-row"><span>تذاكر الدعم</span><strong>{formatNum(data.counts.tickets)}</strong></div>
                  <div className="dev-row"><span>مبادرات</span><strong>{formatNum(data.counts.initiatives)}</strong></div>
                  <div className="dev-row"><span>اقتراحات</span><strong>{formatNum(data.counts.suggestions)}</strong></div>
                  <div className="dev-row"><span>فواتير مدفوعة</span><strong>{formatNum(data.counts.paidBills)} / {formatNum(data.counts.bills)}</strong></div>
                  <div className="dev-row"><span>إشعارات</span><strong>{formatNum(data.counts.notifications)}</strong></div>
                </div>
              </div>
            </section>

            {/* طابور الدعم */}
            <section className="section">
              <div className="section__head">
                <h2>طابور الدعم</h2>
                <Link to="/dashboard/support" className="link-more">افتح مكتب الدعم</Link>
              </div>
              {data.tickets.length === 0 ? (
                <p className="empty">مفيش تذاكر مفتوحة.</p>
              ) : (
                <div className="list">
                  {data.tickets.map((t) => (
                    <Link to="/dashboard/support" className="row" key={t.id}>
                      <span className="row__icon"><Icon name="mail" size={18} /></span>
                      <span className="row__text">
                        <span className="row__title">{t.subject}</span>
                        <span className="row__meta">{t.ownerName} · {t.category} · {timeAgo(t.updatedAt)}</span>
                      </span>
                      <span className={'chip chip--' + (t.status === 'open' ? 'review' : 'resolved')}>
                        {t.status === 'open' ? 'مستنية رد' : 'اترد عليها'}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* سجل النقاط */}
            <section className="section">
              <div className="section__head"><h2>سجل النقاط</h2><span className="section__hint">آخر 15 حركة</span></div>
              <div className="dev-table">
                {data.points.map((p) => (
                  <div className="dev-table__row" key={p.id}>
                    <span className="dev-table__main">{p.title}</span>
                    <span className="dev-table__who">{p.userName}</span>
                    <span className={'dev-table__pts ' + (p.points >= 0 ? 'is-plus' : 'is-minus')}>
                      {p.points >= 0 ? '+' : '−'}{formatNum(Math.abs(p.points))}
                    </span>
                    <span className="dev-table__when">{timeAgo(p.at)}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* آخر الحسابات والبلاغات */}
            <section className="section">
              <div className="section__head"><h2>آخر الحسابات</h2></div>
              <div className="dev-table">
                {data.users.map((u) => (
                  <div className="dev-table__row" key={u.id}>
                    <span className="dev-table__main">{u.name}</span>
                    <span className="dev-table__who">{ROLE_LABEL[u.role] ?? u.role}</span>
                    <span className="dev-table__pts">{u.governorate ?? '—'}</span>
                    <span className="dev-table__when">{u.createdAt ? timeAgo(u.createdAt) : '—'}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="section">
              <div className="section__head"><h2>آخر البلاغات</h2></div>
              <div className="dev-table">
                {data.reports.map((r) => (
                  <div className="dev-table__row" key={r.id}>
                    <span className="dev-table__main">{r.title}</span>
                    <span className="dev-table__who" dir="ltr">{r.code}</span>
                    <span className="dev-table__pts">{SECTORS.find((s) => s.id === r.sector)?.name ?? r.sector}</span>
                    <span className="dev-table__when">{timeAgo(r.at)}</span>
                  </div>
                ))}
              </div>
            </section>

            <button type="button" className="btn btn--ghost btn--block" onClick={() => { signOut(); navigate('/login') }}>
              <Icon name="logout" size={18} /> خروج
            </button>
          </>
        )}
      </main>
    </div>
  )
}
