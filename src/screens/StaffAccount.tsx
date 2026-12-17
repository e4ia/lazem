// حساب موظف حكومي: المواطن بيطلب ينضم لجهة من دليل الجهات برقم الموظف.
// الطلب بيفضل «تحت المراجعة» لحد ما موظف من نفس الجهة أو المطوّر يوافق —
// والطلب لوحده مش بيدّي أي صلاحية.
//
// وموظف الجهة/المطوّر بيشوف الطلبات المعلّقة ويوافق أو يرفض من نفس الشاشة.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type StaffApplication, type StaffApplicationData } from '../api'
import { formatDate, useApp } from '../store'
import { t } from '../i18n'

const STATUS_LABEL: Record<StaffApplication['status'], string> = {
  pending: 'تحت المراجعة',
  approved: 'مقبول',
  rejected: 'مرفوض',
}
const STATUS_CHIP: Record<StaffApplication['status'], string> = {
  pending: 'chip--processing',
  approved: 'chip--resolved',
  rejected: 'chip--rejected',
}

export function StaffAccountScreen() {
  const navigate = useNavigate()
  const { refresh } = useApp()
  const [data, setData] = useState<StaffApplicationData | null>(null)
  const [agencyId, setAgencyId] = useState('')
  const [employeeNumber, setEmployeeNumber] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api.staffApplication().then(setData).catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  function flash(message: string) {
    setToast(message)
    setTimeout(() => setToast(''), 4000)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!agencyId) return setError(t('اختار الجهة اللي بتشتغل فيها.'))
    if (!/^[A-Z0-9][A-Z0-9/-]{3,19}$/i.test(employeeNumber.trim())) {
      return setError(t('رقم الموظف من ٤ إلى ٢٠ حرف أو رقم.'))
    }
    setBusy(true)
    try {
      const res = await api.applyForStaff({ agencyId, employeeNumber: employeeNumber.trim().toUpperCase(), note: note.trim() })
      flash(res.message)
      setEmployeeNumber('')
      setNote('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني'))
    } finally {
      setBusy(false)
    }
  }

  async function review(application: StaffApplication, action: 'approve' | 'reject') {
    setBusy(true)
    setError('')
    try {
      const res = await api.reviewStaffApplication(application.id, action)
      flash(res.message)
      await load()
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني'))
    } finally {
      setBusy(false)
    }
  }

  const application = data?.application ?? null
  const pending = data?.pendingReview ?? []
  const agencyName = (id: string) => data?.agencies.find((a) => a.id === id)?.name ?? id

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader
        title={t('حساب موظف حكومي')}
        subtitle={data?.current.role === 'staff' ? t('حسابك موظف بالفعل') : t('طلب الانضمام لجهة حكومية')}
        onBack={() => navigate('/menu')}
      />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {toast && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {toast}</p>}

        <p className="tour-note">
          <Icon name="badge" size={14} />
          {t('الطلب مش بيدّي أي صلاحيات. الحساب بيتحول لحساب موظف بس لما موظف موجود في نفس الجهة أو المطوّر يوافق على الطلب.')}
        </p>

        {data?.current.role === 'staff' && (
          <section className="section">
            <div className="section__head"><h2>{t('حسابك الحالي')}</h2></div>
            <div className="kv">
              <div className="kv__row"><span>{t('الدور')}</span><strong>{t('موظف حكومي')}</strong></div>
              <div className="kv__row"><span>{t('الجهة')}</span><strong>{agencyName(data.current.agencyId ?? '')}</strong></div>
            </div>
            <button type="button" className="btn btn--soft btn--block" onClick={() => navigate('/staff')}>
              <Icon name="badge" size={18} /> {t('افتح لوحة الموظف')}
            </button>
          </section>
        )}

        {application && (
          <section className="section">
            <div className="section__head">
              <h2>{t('طلبك')}</h2>
              <span className={'chip ' + STATUS_CHIP[application.status]}>{t(STATUS_LABEL[application.status])}</span>
            </div>
            <div className="kv">
              <div className="kv__row"><span>{t('الجهة')}</span><strong>{application.agencyName}</strong></div>
              <div className="kv__row"><span>{t('رقم الموظف')}</span><strong dir="ltr">{application.employeeNumber}</strong></div>
              <div className="kv__row"><span>{t('تاريخ الطلب')}</span><strong>{formatDate(application.createdAt)}</strong></div>
              {application.reviewedAt && <div className="kv__row"><span>{t('تاريخ المراجعة')}</span><strong>{formatDate(application.reviewedAt)}</strong></div>}
              {application.reviewNote && <div className="kv__row"><span>{t('ملاحظة المراجع')}</span><strong>{application.reviewNote}</strong></div>}
            </div>
            {application.status === 'pending' && (
              <p className="prototype-notice"><Icon name="clock" size={17} /> {t('طلبك في الطابور. الصلاحيات بتتفعّل بعد الموافقة بس.')}</p>
            )}
          </section>
        )}

        {data?.canApply && application?.status !== 'pending' && (
          <form className="section" onSubmit={submit}>
            <div className="section__head"><h2>{t('طلب جديد')}</h2></div>

            <label className="field">
              <span className="field__label">{t('الجهة')}</span>
              <div className="field__box">
                <Icon name="landmark" size={19} className="field__icon" />
                <select value={agencyId} onChange={(e) => setAgencyId(e.target.value)} disabled={busy}>
                  <option value="">{t('اختار الجهة')}</option>
                  {(data?.agencies ?? []).map((agency) => (
                    <option key={agency.id} value={agency.id}>{agency.name}</option>
                  ))}
                </select>
              </div>
            </label>

            <label className="field">
              <span className="field__label">{t('رقم الموظف')}</span>
              <div className="field__box">
                <Icon name="id" size={19} className="field__icon" />
                <input
                  dir="ltr"
                  value={employeeNumber}
                  maxLength={20}
                  disabled={busy}
                  placeholder="EMP-1234"
                  onChange={(e) => setEmployeeNumber(e.target.value.replace(/[^a-zA-Z0-9/-]/g, '').toUpperCase())}
                />
              </div>
              <span className="field__hint">{t('رقم الموظف في الجهة، من ٤ إلى ٢٠ حرف أو رقم.')}</span>
            </label>

            <label className="field">
              <span className="field__label">{t('ملاحظة (اختياري)')}</span>
              <div className="field__box field__box--area">
                <textarea
                  value={note}
                  maxLength={300}
                  rows={3}
                  disabled={busy}
                  placeholder={t('المسمى الوظيفي أو الإدارة اللي بتشتغل فيها')}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </label>

            <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
              {busy ? <Icon name="loader" size={20} className="spin" /> : <><Icon name="send" size={18} /> {t('ابعت طلب الانضمام')}</>}
            </button>
          </form>
        )}

        {data?.canReview && (
          <section className="section">
            <div className="section__head">
              <h2>{t('طلبات مستنية مراجعتك')}</h2>
              <span className="count-pill">{pending.length}</span>
            </div>
            <div className="list">
              {pending.map((item) => (
                <article className="row" key={item.id} style={{ flexWrap: 'wrap' }}>
                  <span className="row__icon"><Icon name="user" size={19} /></span>
                  <span className="row__text">
                    <span className="row__title">{item.applicantName}</span>
                    <span className="row__meta">{item.agencyName} · {t('رقم الموظف')}: <bdi dir="ltr">{item.employeeNumber}</bdi></span>
                    {item.note && <span className="row__meta">{item.note}</span>}
                    <span className="row__meta">{formatDate(item.createdAt)}</span>
                    <span className="row__meta" style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => review(item, 'approve')}>
                        <Icon name="check" size={15} /> {t('موافقة')}
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => review(item, 'reject')}>
                        {t('رفض')}
                      </button>
                    </span>
                  </span>
                </article>
              ))}
              {pending.length === 0 && <p className="empty">{t('مفيش طلبات مستنية.')}</p>}
            </div>
          </section>
        )}

        <p className="footnote">{t('البيانات دي للنسخة التجريبية. ربط الحساب بالجهة في النسخة الحقيقية بيتأكد من سجل الموظفين الرسمي.')}</p>
      </main>

      <BottomNav />
    </div>
  )
}
