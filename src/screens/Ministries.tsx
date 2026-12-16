// مواقع الوزارات: صفحة واحدة فيها اللينك الرسمي لكل وزارة، بتفتح في تاب جديد.
// مفيش أي بيانات بتتبعت للوزارة — دي لينكات بس.

import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { SECTORS } from '../data'
import { MINISTRIES, MINISTRIES_CHECKED, domainOf } from '../ministries'
import { formatDate } from '../store'
import { t } from '../i18n'

export function MinistriesScreen() {
  const navigate = useNavigate()

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader
        title={t('مواقع الوزارات')}
        subtitle={t('اللينكات الرسمية لكل وزارة')}
        onBack={() => navigate('/menu')}
      />

      <main className="screen__body">
        <p className="tour-note">
          <Icon name="info" size={14} />{' '}
          {t('اللينكات دي بتفتح الموقع الرسمي في تاب جديد. التطبيق مش بيتحكم في محتوى المواقع، وبنراجع اللينكات كل فترة.')}
        </p>

        <div className="ministry-grid">
          {MINISTRIES.map((m) => {
            const sector = SECTORS.find((s) => s.id === m.sector)
            return (
              <a
                key={m.id}
                className="ministry"
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('{0} — الموقع الرسمي', { 0: t(m.name) })}
              >
                <span className="ministry__logo" style={sector ? { background: sector.tint } : undefined}>
                  {sector?.emblem
                    ? <img src={sector.emblem} alt="" loading="lazy" />
                    : <Icon name={m.icon} size={22} />}
                </span>
                <span className="ministry__text">
                  <strong>{t(m.name)}</strong>
                  <small dir="ltr">{domainOf(m.url)}</small>
                </span>
                <span className="ministry__go"><Icon name="arrow-out" size={16} /></span>
              </a>
            )
          })}
        </div>

        <div className="ministry-foot">
          <span>{t('آخر مراجعة للينكات: {0}', { 0: formatDate(MINISTRIES_CHECKED) })}</span>
          <button type="button" className="link-more" onClick={() => navigate('/support')}>
            {t('لقيت لينك مش شغال؟ كلّم الدعم')}
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
