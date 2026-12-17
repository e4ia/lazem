// أرقام الطوارئ: ضغطة واحدة بتبدأ المكالمة (روابط tel: بتفتح الاتصال على الموبايل).
// مستخدمة في الرئيسية كشبكة، وفي مسار البلاغ كزرار «طوارئ» بيفتح شيت.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'
import { EMERGENCY } from '../data'
import { t } from '../i18n'

// شبكة الرئيسية: كروت كبيرة سهلة الضغط
export function EmergencyGrid() {
  return (
    <div className="em-grid">
      {EMERGENCY.map((e) => (
        <a key={e.serviceId} href={`tel:${e.number}`} className="em-card">
          <span className="em-card__icon"><Icon name={e.icon} size={21} /></span>
          <span className="em-card__text">
            <span className="em-card__name">{t(e.name)}</span>
            <span className="em-card__num" dir="ltr">{e.number}</span>
          </span>
          <span className="em-card__call"><Icon name="phone" size={15} /></span>
        </a>
      ))}
    </div>
  )
}

// زرار الطوارئ اللي بيقعد في هيدر أي شاشة (زي مسار البلاغ)
export function EmergencyButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" className="icon-btn icon-btn--danger" onClick={() => setOpen(true)} aria-label={t('أرقام الطوارئ')}>
        <Icon name="alert" size={19} />
      </button>

      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head">
              <h3>{t('أرقام الطوارئ')}</h3>
              <button type="button" className="icon-btn icon-btn--light" onClick={() => setOpen(false)} aria-label={t('إغلاق')}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="sheet__body">
              {EMERGENCY.map((e) => (
                <a key={e.serviceId} href={`tel:${e.number}`} className="em-row">
                  <span className="em-card__icon"><Icon name={e.icon} size={20} /></span>
                  <span className="em-card__text">
                    <span className="em-card__name">{t(e.name)}</span>
                    <span className="em-card__num" dir="ltr">{e.number}</span>
                  </span>
                  <span className="em-row__call"><Icon name="phone" size={16} /> {t('اتصال')}</span>
                </a>
              ))}
              <Link className="btn btn--soft btn--block" onClick={() => setOpen(false)} to="/agencies">{t('دليل الجهات')}</Link>
              <p className="sheet__note">{t('الضغط على أي رقم بيبدأ المكالمة على طول.')}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
