// الأجهزة: كل جهاز داخل على الحساب، مكانه، آخر نشاط، وإمكانية تسجيل خروجه.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type Device } from '../api'
import { timeAgo } from '../store'
import { t } from '../i18n'

const TYPE_ICON: Record<Device['type'], string> = { phone: 'phone', tablet: 'tablet', laptop: 'laptop' }
const TYPE_LABEL: Record<Device['type'], string> = { phone: 'موبايل', tablet: 'تابلت', laptop: 'لابتوب' }

export function DevicesScreen() {
  const navigate = useNavigate()
  const [devices, setDevices] = useState<Device[]>([])
  const [error, setError] = useState('')
  const [target, setTarget] = useState<Device | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')

  const load = () => api.devices().then((res) => setDevices(res.devices)).catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  async function confirmSignOut() {
    if (!target) return
    setBusy(true)
    try {
      const res = await api.signOutDevice(target.id)
      setDevices(res.devices)
      setTarget(null)
      setToast(t('تم تسجيل خروج {0}', { 0: target.name }))
      setTimeout(() => setToast(''), 2600)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <ScreenHeader title={t('أجهزتي')} subtitle={t('كل جهاز داخل على حسابك')} onBack={() => navigate('/settings')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {toast && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {toast}</p>}

        <div className="list">
          {devices.map((d) => (
            <div className="row row--static" key={d.id}>
              <span className="row__icon"><Icon name={TYPE_ICON[d.type]} size={19} /></span>
              <span className="row__text">
                <span className="row__title">
                  {d.name}
                  {d.current && <span className="chip chip--resolved dev-now">{t('هذا الجهاز')}</span>}
                </span>
                <span className="row__meta">
                  {t(TYPE_LABEL[d.type])} · {d.city} · آخر نشاط {timeAgo(d.lastActiveAt)}
                </span>
              </span>
              {!d.current && (
                <button type="button" className="link-btn link-btn--danger" onClick={() => setTarget(d)}>{t('تسجيل خروج')}</button>
              )}
            </div>
          ))}
          {devices.length === 0 && !error && <p className="empty">{t('بنحمّل الأجهزة…')}</p>}
        </div>

        <p className="footnote">{t('لو شفت جهاز مش عارفه، سجّل خروجه وغيّر كلمة المرور من حسابك.')}</p>
      </main>

      {target && (
        <div className="sheet-backdrop" onClick={() => setTarget(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head">
              <h3>{t('تسجيل خروج جهاز')}</h3>
              <button type="button" className="icon-btn icon-btn--light" onClick={() => setTarget(null)} aria-label={t('إغلاق')}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="sheet__body">
              <p className="sheet__note">{t('هنسجّل خروج')}<strong>{target.name}</strong> ({target.city})، وهيتشال من قايمة أجهزتك.
                هتحتاج تسجّل دخول تاني عليه.
              </p>
              <div className="sheet-actions">
                <button type="button" className="btn btn--primary" disabled={busy} onClick={confirmSignOut}>
                  {busy ? t('بيسجّل الخروج…') : t('أيوه، سجّل الخروج')}
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => setTarget(null)}>{t('إلغاء')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
