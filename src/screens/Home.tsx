// الشاشة الرئيسية: الترحيب، أزرار الطوارئ، شبكة الوزارات، الداشبورد، آخر البلاغات، والإشعارات.

import { Link, useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { SectorMark } from '../components/SectorMark'
import { LogoBadge, Wordmark } from '../components/Logo'
import { SECTORS, STATUS_LABEL } from '../data'
import { EmergencyGrid } from '../components/Emergency'
import { formatNum, timeAgo, useApp } from '../store'
import { api, type AreaStats } from '../api'
import { getAgency } from '../agencies'
import { useEffect, useState } from 'react'
import { t, useI18n } from '../i18n'

export function HomeScreen() {
  const { user, points, reports, notifications } = useApp()
  const { lang } = useI18n()
  const [area, setArea] = useState<AreaStats | null>(null)

  // إحصائيات المنطقة: أرقام حقيقية من السيرفر (بلاغات محافظتك اللي اتحلت الشهر ده)
  useEffect(() => {
    api.areaStats().then(setArea).catch(() => setArea(null))
  }, [])
  const navigate = useNavigate()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? t('صباح الخير') : t('مساء الخير')
  const unread = notifications.filter((n) => !n.read).length

  const sectors = SECTORS
  const resolved = reports.filter((r) => r.status === 'resolved').length

  return (
    <div className="screen screen--with-nav">
      <header className="home-header">
        <div className="home-header__top">
          <div className="home-header__brand">
            <LogoBadge size={38} gap="#0E4A5C" />
            <div className="home-header__brandtext">
              <Wordmark size={20} color="#FFFFFF" />
              <span className="home-header__hello">{greeting}{lang === 'ar' ? '، ' : ', '}<span className="handle" dir="ltr">@{user?.username}</span></span>
            </div>
          </div>
          <div className="home-header__actions">
            <button
              type="button"
              className="icon-btn icon-btn--glass"
              aria-label={t('الإشعارات')}
              onClick={() => navigate('/notifications')}
            >
              <Icon name="bell" size={20} />
              {unread > 0 && <span className="dot" />}
            </button>
            <Link to="/wallet" className="points-pill">
              <Icon name="star" size={15} />
              {formatNum(points)}
            </Link>
          </div>
        </div>

        {/* خانة البحث بتفتح شاشة البحث الكاملة: خدمات، بلاغات، ومعالم */}
        <button type="button" className="search search--btn" onClick={() => navigate('/search')}>
          <Icon name="search" size={18} />
          <span>{t('ابحث عن خدمة، جهة، أو رقم طوارئ')}</span>
        </button>
      </header>

      <main className="screen__body">
        {user?.role === 'staff' && (
          <Link to="/staff" className="staff-banner">
            <span className="staff-banner__icon"><Icon name="briefcase" size={20} /></span>
            <span>
              <strong>{t('لوحة الموظف')}</strong>
              <small>بلاغات {getAgency(user.agencyId)?.name ?? SECTORS.find((s) => s.id === user.sector)?.name} في طابور الانتظار</small>
            </span>
            <Icon name="chevron-left" size={18} />
          </Link>
        )}

        {/* زر البلاغ الأساسي */}
        <section className="hero">
          <div className="hero__text">
            <span className="hero__eyebrow">{t('بلاغ في 30 ثانية')}</span>
            <h2>{t('في حاجة غلط في شارعك؟')}</h2>
            <p>{t('صوّرها، والتطبيق بيسجل مكانك لوحده ويروح للجهة المسؤولة.')}</p>
            <Link to="/report" className="btn btn--white">{t('ابدأ بلاغ')}<Icon name="chevron-left" size={18} />
            </Link>
          </div>
          <div className="hero__art" aria-hidden="true">
            <span className="hero__pin"><Icon name="pin" size={30} /></span>
            </div>
        </section>

        {/* أرقام الطوارئ */}
        <section className="section">
          <div className="section__head">
            <h2>{t('أرقام الطوارئ')}</h2>
            <Link className="link-more" to="/agencies">{t('دليل الجهات')}</Link>
          </div>
          <EmergencyGrid />
        </section>

        {/* الوزارات والخدمات */}
        <section className="section">
          <div className="section__head">
            <h2>{t('الوزارات والخدمات')}</h2>
            <button type="button" className="link-more" onClick={() => navigate('/menu')}>{t('الكل')}</button>
          </div>
          <div className="grid-services">
            {sectors.map((s) => (
              <button
                key={s.id}
                type="button"
                className="service"
                onClick={() => navigate(`/report?sector=${s.id}`)}
              >
                <SectorMark sector={s} size={54} />
                <span className="service__name">{t(s.name)}</span>
                <span className="service__desc">{t(s.desc)}</span>
              </button>
            ))}
            {sectors.length === 0 && <p className="empty-inline">{t('مفيش نتائج للبحث ده')}</p>}
          </div>
        </section>

        {/* الداشبورد */}
        <section className="section">
          <div className="section__head"><h2>{t('لوحتك')}</h2></div>
          <div className="stats">
            <div className="stat">
              <span className="stat__value">{formatNum(reports.length)}</span>
              <span className="stat__label">{t('بلاغاتك')}</span>
            </div>
            <div className="stat">
              <span className="stat__value">{formatNum(resolved)}</span>
              <span className="stat__label">{t('اتحلت')}</span>
            </div>
            <div className="stat">
              <span className="stat__value">{formatNum(points)}</span>
              <span className="stat__label">{t('نقطة')}</span>
            </div>
          </div>
        </section>

        {/* منطقتك الشهر ده */}
        {area && (
          <section className="section">
            <div className="section__head">
              <h2>{t('منطقتك الشهر ده')}</h2>
              <span className="section__hint">{t(area.governorate)}</span>
            </div>

            <div className="area-card">
              <div className="area-card__stats">
                <div>
                  <strong>{formatNum(area.resolvedThisMonth)}</strong>
                  <span>{t('بلاغ اتحل في محافظتك')}</span>
                </div>
                <div>
                  <strong>{formatNum(area.openInArea)}</strong>
                  <span>{t('بلاغ لسه شغال')}</span>
                </div>
                <div>
                  <strong>{formatNum(area.myResolved)}</strong>
                  <span>{t('من بلاغاتك اتحل')}</span>
                </div>
              </div>

              <div className="area-card__badge">
                <span className="area-card__medal"><Icon name="trophy" size={20} /></span>
                <div className="area-card__badge-text">
                  <strong>{area.badge ? t(area.badge.name) : t('لسه بدري على الشارة')}</strong>
                  <p>
                    {area.next
                      ? t('فاضل {0} نشاط وتوصل لـ «{1}»', { 0: Math.max(0, area.next.need - area.score), 1: t(area.next.name) })
                      : t('وصلت لأعلى شارة — شكرًا لمشاركتك.')}
                  </p>
                  <div className="area-card__bar"><span style={{ width: `${Math.round(area.progress * 100)}%` }} /></div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* آخر البلاغات */}
        <section className="section">
          <div className="section__head">
            <h2>{t('آخر بلاغاتك')}</h2>
            <button type="button" className="link-more" onClick={() => navigate('/reports')}>{t('شوف الكل')}</button>
          </div>
          <div className="list">
            {reports.slice(0, 2).map((r) => (
              <button key={r.id} type="button" className="row" onClick={() => navigate('/reports')}>
                <span className="row__icon">
                  <Icon name={SECTORS.find((s) => s.id === r.sector)?.icon ?? 'check'} size={20} />
                </span>
                <span className="row__text">
                  <span className="row__title">{r.title}</span>
                  <span className="row__meta">{getAgency(r.agencyId)?.name ?? timeAgo(r.createdAt)} · <bdi>{r.code}</bdi></span>
                </span>
                <span className={'chip chip--' + r.status}>{t(STATUS_LABEL[r.status])}</span>
              </button>
            ))}
            {reports.length === 0 && (
              <p className="empty-inline">{t('لسه مفيش بلاغات. ابدأ أول بلاغ من فوق.')}</p>
            )}
          </div>
        </section>

        {/* دعوة لاستبدال النقاط */}
        <section className="promo">
          <div>
            <h3>{t('نقاطك بقت فلوس')}</h3>
            <p>{t('حوّل نقاطك لكاش، رغيف تموين، أو باقة إنترنت.')}</p>
          </div>
          <Link to="/wallet" className="btn btn--ghost btn--sm">{t('المحفظة')}</Link>
        </section>

        <p className="footnote">{t('نسخة تجريبية — بيانات وهمية على سيرفر محلي.')}</p>
      </main>

      <BottomNav />
    </div>
  )
}
