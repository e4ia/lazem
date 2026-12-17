// «بلاغاتي»: كل بلاغات المستخدم مع الفلترة بالحالة وتفاصيل كل بلاغ (خط زمني).

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { SECTORS, STATUS_LABEL } from '../data'
import { formatDate, useApp } from '../store'
import { t } from '../i18n'
import { WarningProgress } from './ReportQuality'
import { getAgency } from '../agencies'

const FILTERS = [
  { id: 'all', label: t('الكل') },
  { id: 'review', label: t('قيد المراجعة') },
  { id: 'processing', label: t('جاري المعالجة') },
  { id: 'resolved', label: t('تم الحل') },
  { id: 'rejected', label: t('مرفوض') },
]

export function ReportsScreen() {
  const { reports, user } = useApp()
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState<string | null>(null)

  const list = filter === 'all' ? reports : reports.filter((r) => r.status === filter)

  return (
    <div className="screen screen--with-nav">
      <header className="page-header">
        <h1>{t('بلاغاتي')}</h1>
        <p>{reports.length} بلاغ · بتتابع حالتها هنا</p>
      </header>

      <main className="screen__body">
        {user?.reportQuality && user.reportQuality.count > 0 && <WarningProgress count={user.reportQuality.count} next={user.reportQuality.next} />}
        <div className="chips-row chips-row--scroll">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={'chip chip--filter' + (filter === f.id ? ' is-active' : '')}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {list.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__icon"><Icon name="file" size={30} /></span>
            <p>{t('مفيش بلاغات في القسم ده.')}</p>
            <Link to="/report" className="btn btn--primary btn--sm"><Icon name="plus" size={16} /> {t('بلاغ جديد')}</Link>
          </div>
        )}

        <div className="report-list">
          {list.map((r) => {
            const sector = SECTORS.find((s) => s.id === r.sector)
            const agencyName = getAgency(r.agencyId)?.name
            const expanded = open === r.id
            return (
              <article key={r.id} className="report-card">
                <button type="button" className="report-card__head" onClick={() => setOpen(expanded ? null : r.id)}>
                  {sector && (
                  <span className="report-card__icon" style={{ background: sector.tint, color: sector.color }}>
                    <Icon name={sector.icon} size={18} variant="solid" />
                  </span>
                )}
                  <span className="report-card__text">
                    <span className="report-card__title">{r.title}</span>
                    {agencyName && <span className="report-agency-name">{agencyName}</span>}
                    <span className="report-card__meta">
                      <Icon name="clock" size={12} /> {formatDate(r.createdAt)} · {r.code}
                    </span>
                  </span>
                  <span className={'chip chip--' + r.status}>{t(STATUS_LABEL[r.status])}</span>
                  <Icon name="chevron-down" size={16} className={'report-card__chevron' + (expanded ? ' is-open' : '')} />
                </button>

                {r.quality && <div className="report-card__body"><Link className="btn btn--soft btn--sm" to={`/reports/quality/${r.id}`}><Icon name="alert" size={15} /> {r.quality.title}: راجع الخطوات</Link></div>}
                {expanded && (
                  <div className="report-card__body">
                    {r.photo && <img className="report-card__photo" src={r.photo} alt={t('صورة البلاغ')} />}
                    <p className="report-card__desc">{r.description || t('بدون تفاصيل إضافية')}</p>
                    <p className="report-card__addr"><Icon name="pin" size={13} /> {r.address}</p>

                    <div className="timeline timeline--vertical">
                      {r.timeline.map((step, i) => (
                        <div key={i} className="timeline__step is-done">
                          <span className="timeline__dot"><Icon name="check" size={11} /></span>
                          <span>
                            <strong>{t(STATUS_LABEL[step.status] ?? step.status)}</strong>
                            <small>{t(step.note)} · {formatDate(step.at)}</small>
                          </span>
                        </div>
                      ))}
                    </div>

                    {r.status !== 'rejected' && <p className="report-card__points">
                      <Icon name="star" size={14} /> {r.duplicate ? 'اتقفل كمكرر بدون نقاط' : r.status === 'resolved' ? t('+{0} نقطة اتضافت', { 0: r.pointsAwarded ?? r.points }) : t('+{0} نقطة عند الحل', { 0: r.points })}
                    </p>}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
