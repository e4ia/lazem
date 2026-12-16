// لوحة الموظف الحكومي: بلاغات القطاع بتاعه، بيستلمها، وبعدين يأكد الحل —
// ولحظة تأكيد الحل النقاط بتتحول تلقائي لمحفظة المواطن.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ScreenHeader } from '../components/ScreenHeader'
import { Icon } from '../components/Icon'
import { SectorMark } from '../components/SectorMark'
import { SECTORS, STATUS_LABEL } from '../data'
import { timeAgo, useApp } from '../store'
import { t } from '../i18n'

const FILTERS = [
  { id: 'review', label: 'جديدة' },
  { id: 'processing', label: 'جاري العمل' },
  { id: 'resolved', label: 'اتحلت' },
  { id: 'all', label: 'الكل' },
]

export function StaffScreen() {
  const navigate = useNavigate()
  const { user, staffReports, staffClusters, loadStaffQueue, staffUpdate, resolveCluster } = useApp()

  const [filter, setFilter] = useState('review')
  const [openId, setOpenId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadStaffQueue().catch(() => setError('مش قادر أجيب البلاغات، جرّب تحديث الصفحة.'))
  }, [loadStaffQueue])

  const sector = SECTORS.find((s) => s.id === user?.sector)
  const list = filter === 'all' ? staffReports : staffReports.filter((r) => r.status === filter)
  const current = staffReports.find((r) => r.id === openId) ?? null
  const newCount = staffReports.filter((r) => r.status === 'review').length
  const clusters = staffClusters.filter((c) => c.openCount > 0)

  // حل مجموعة كبلاغ واحد: النقاط بتتحول مرة واحدة
  async function resolveOneCluster(ids: string[]) {
    setBusy(true)
    setError('')
    try {
      const res = await resolveCluster(ids)
      setToast(`اتقفلت ${res.resolved} بلاغ كمجموعة واحدة — ${res.awarded} نقطة اتحولت لصاحب البلاغ الأساسي`)
      setTimeout(() => setToast(''), 5000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ في قفل المجموعة')
    } finally {
      setBusy(false)
    }
  }

  async function act(action: 'accept' | 'resolve' | 'reject') {
    if (!current) return
    setBusy(true)
    setError('')
    try {
      const points = await staffUpdate(current.id, action)
      setOpenId(null)
      setToast(
        action === 'resolve'
          ? `تم تأكيد الحل — ${points} نقطة اتحولت لمحفظة ${current.ownerName}`
          : action === 'accept'
            ? 'البلاغ بقى «جاري المعالجة»'
            : 'البلاغ اترفض ووصل إشعار لصاحبه',
      )
      setTimeout(() => setToast(''), 4500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ في تحديث البلاغ')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <ScreenHeader
        title="لوحة الموظف"
        subtitle={sector ? `قطاع ${sector.name}` : ''}
        action={
          <button type="button" className="icon-btn icon-btn--light" onClick={() => loadStaffQueue()} aria-label="تحديث">
            <Icon name="refresh" size={18} />
          </button>
        }
        onBack={() => navigate('/home')}
      />

      <div className="staff-head">
        {sector ? <SectorMark sector={sector} size={44} /> : <span className="staff-head__avatar">{user?.name?.slice(0, 1)}</span>}
        <div>
          <strong>{user?.name}</strong>
          <p><Icon name="shield-check" size={13} /> موظف حكومي · {sector?.name}</p>
        </div>
        <div className="staff-head__count">
          <strong>{newCount}</strong>
          <span>بلاغ جديد</span>
        </div>
      </div>

      <main className="screen__body">
        {toast && <div className="toast"><Icon name="check" size={16} /> {toast}</div>}
        {error && <p className="form-error">{error}</p>}

        {/* كشف التكرار: بلاغات كتير على نفس المكان = مشكلة واحدة أكبر */}
        {clusters.map((c) => (
          <section className="cluster-card" key={c.id}>
            <div className="cluster-card__head">
              <span className="cluster-card__icon"><Icon name="alert" size={20} /></span>
              <div>
                <strong>{t('{0} بلاغات على نفس المكان — مشكلة واحدة كبيرة', { 0: c.count })}</strong>
                <p><Icon name="pin" size={12} /> {c.address} · {t('في نطاق {0} متر', { 0: c.radiusMeters })}</p>
              </div>
            </div>
            <ul className="cluster-card__list">
              {c.titles.slice(0, 4).map((title) => <li key={title}>{title}</li>)}
              {c.titles.length > 4 && <li className="cluster-card__more">{t('و{0} عناوين تانية', { 0: c.titles.length - 4 })}</li>}
            </ul>
            <div className="cluster-card__foot">
              <span>{t('مفتوح منها: {0} من {1}', { 0: c.openCount, 1: c.count })}</span>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                disabled={busy}
                onClick={() => { void resolveOneCluster(c.reportIds) }}
              >
                <Icon name="check-circle" size={16} /> {t('اقفلها كبلاغ واحد')}
              </button>
            </div>
          </section>
        ))}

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
            <span className="empty-state__icon"><Icon name="check" size={30} /></span>
            <p>مفيش بلاغات في القسم ده.</p>
          </div>
        )}

        <div className="report-list">
          {list.map((r) => (
            <button key={r.id} type="button" className="report-card report-card--queue" onClick={() => setOpenId(r.id)}>
              <div className="report-card__head">
                {sector && (
                  <span className="report-card__icon" style={{ background: sector.tint, color: sector.color }}>
                    <Icon name={sector.icon} size={18} variant="solid" />
                  </span>
                )}
                <span className="report-card__text">
                  <span className="report-card__title">{r.title}</span>
                  <span className="report-card__meta"><Icon name="clock" size={12} /> {timeAgo(r.createdAt)} · {r.ownerName}</span>
                </span>
                {r.cluster && <span className="chip chip--cluster">{t('ضمن {0} بلاغ', { 0: r.cluster.count })}</span>}
                <span className={'chip chip--' + r.status}>{STATUS_LABEL[r.status]}</span>
              </div>
              <div className="report-card__foot">
                <span><Icon name="pin" size={13} /> {r.address}</span>
                <span>{r.code}</span>
              </div>
            </button>
          ))}
        </div>
      </main>

      {current && (
        <div className="sheet-backdrop" onClick={() => setOpenId(null)}>
          <div className="sheet sheet--tall" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head">
              <h3>{current.title}</h3>
              <button type="button" className="icon-btn icon-btn--light" onClick={() => setOpenId(null)} aria-label="إغلاق">
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="sheet__body">
              {current.photo && <img className="report-card__photo" src={current.photo} alt="صورة البلاغ" />}
              <p className="report-card__desc">{current.description || 'بدون تفاصيل إضافية'}</p>

              <div className="kv">
                <div className="kv__row"><span>رقم البلاغ</span><strong>{current.code}</strong></div>
                <div className="kv__row"><span>المواطن</span><strong>{current.ownerName}</strong></div>
                <div className="kv__row"><span>الهاتف</span><strong dir="ltr">{current.ownerPhone}</strong></div>
                <div className="kv__row"><span>المكان</span><strong>{current.address}</strong></div>
                <div className="kv__row"><span>الإحداثيات</span><strong dir="ltr">{current.lat?.toFixed(4)}, {current.lng?.toFixed(4)}</strong></div>
                <div className="kv__row"><span>الحالة</span><strong>{STATUS_LABEL[current.status]}</strong></div>
              </div>

              <div className="timeline timeline--vertical">
                {current.timeline.map((t, i) => (
                  <div key={i} className="timeline__step is-done">
                    <span className="timeline__dot"><Icon name="check" size={11} /></span>
                    <span>
                      <strong>{STATUS_LABEL[t.status] ?? t.status}</strong>
                      <small>{t.note}</small>
                    </span>
                  </div>
                ))}
              </div>

              {current.status === 'review' && (
                <button type="button" className="btn btn--primary btn--block" onClick={() => act('accept')} disabled={busy}>
                  {busy ? <Icon name="loader" size={18} className="spin" /> : <><Icon name="check-circle" size={18} /> استلام البلاغ وبدء المعالجة</>}
                </button>
              )}

              {current.status === 'processing' && (
                <button type="button" className="btn btn--success btn--block" onClick={() => act('resolve')} disabled={busy}>
                  {busy ? <Icon name="loader" size={18} className="spin" /> : <><Icon name="check-circle" size={18} /> تأكيد الحل وإضافة {current.points} نقطة</>}
                </button>
              )}

              {current.status !== 'resolved' && current.status !== 'rejected' && (
                <button type="button" className="btn btn--ghost btn--block" onClick={() => act('reject')} disabled={busy}>
                  <Icon name="x-circle" size={18} /> رفض البلاغ
                </button>
              )}

              <a href={`tel:${current.ownerPhone}`} className="btn btn--soft btn--block">
                <Icon name="phone" size={17} /> اتصل بصاحب البلاغ
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
