// تحديثات الموقع: كل تحسين نزل للتطبيق بتاريخه.
// المحتوى كله من ملف واحد (src/changelog.ts) — تحديث جديد = سطر واحد.

import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { UPDATES, formatUpdateDate } from '../changelog'
import { t } from '../i18n'

export function UpdatesScreen() {
  const navigate = useNavigate()

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('تحديثات الموقع')} subtitle={t('كل اللي اتغير في التطبيق، بتاريخه')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        <p className="tour-note">
          <Icon name="info" size={14} />{t('بننشر كل تحديث هنا أول ما ينزل. الأحدث فوق.')}</p>

        <ol className="changelog">
          {UPDATES.map((u, i) => (
            <li key={u.date + u.title} className={'changelog__item' + (i === 0 ? ' is-new' : '')}>
              <div className="changelog__head">
                <span className="changelog__date">{formatUpdateDate(u.date)}</span>
                {i === 0 && <span className="chip chip--resolved">{t('جديد')}</span>}
              </div>
              <h2 className="changelog__title">{t(u.title)}</h2>
              <ul className="changelog__list">
                {u.items.map((item) => <li key={item}>{t(item)}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </main>

      <BottomNav />
    </div>
  )
}
