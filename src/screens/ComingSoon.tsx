// شاشة "قريبًا" — كل ميزة من فكرتك اللي لسه مش مبنية بتظهر هنا بتصميم واضح
// عشان اللجنة تشوف إنها متصممة ومخططة، مش ناقصة.

import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ScreenHeader } from '../components/ScreenHeader'
import { Icon } from '../components/Icon'
import { COMING_SOON } from '../data'
import { t } from '../i18n'

export function ComingSoon() {
  const { id = '' } = useParams()
  const feature = COMING_SOON[id]
  const [joined, setJoined] = useState(false)

  if (!feature) {
    return (
      <div className="screen">
        <ScreenHeader title={t('ميزة غير معروفة')} />
        <div className="screen__body">
          <p className="empty">{t('الصفحة دي مش موجودة.')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <ScreenHeader title={t(feature.title)} subtitle={t('قريبًا في نسخة قادمة')} />

      <div className="screen__body">
        <div className="soon-hero">
          <span className="soon-hero__icon">
            <Icon name={feature.icon} size={34} />
          </span>
          <span className="soon-hero__badge">
            <Icon name="sparkles" size={13} />{t('قيد التطوير')}</span>
          <h2>{t(feature.title)}</h2>
          <p>{t(feature.text)}</p>
        </div>

        <ul className="bullets">
          {feature.bullets.map((b) => (
            <li key={b}>
              <span className="bullets__tick"><Icon name="check" size={14} /></span>
              {t(b)}
            </li>
          ))}
        </ul>

        <button
          type="button"
          className={'btn btn--block ' + (joined ? 'btn--success' : 'btn--primary')}
          onClick={() => setJoined(true)}
        >
          {joined ? <><Icon name="check" size={18} /> {t('هنبلغك أول ما تتوفر')}</> : <><Icon name="bell-ring" size={18} /> {t('أبلغني أول ما تتوفر')}</>}
        </button>

        <p className="footnote">{t('الميزة دي جاهزة في خطة المنتج، والـ API بتاعها هيتضاف في المرحلة الجاية.')}</p>
      </div>
    </div>
  )
}
