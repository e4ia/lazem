// القائمة: الملف الشخصي، كل الخدمات (المبنية وقريبًا)، أرقام الطوارئ، وتسجيل الخروج.

import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { EMERGENCY, MENU_GROUPS } from '../data'
import { formatNum, useApp } from '../store'
import { t } from '../i18n'

export function MenuScreen() {
  const navigate = useNavigate()
  const { user, points, signOut } = useApp()

  const maskedId = user?.nationalId ? user.nationalId.slice(0, 4) + '••••••••' + user.nationalId.slice(-2) : ''

  async function logout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="screen screen--with-nav">
      <header className="page-header">
        <h1>{t('القائمة')}</h1>
        <p>{t('كل خدمات لازم في مكان واحد')}</p>
      </header>

      <main className="screen__body">
        <button type="button" className="profile-card profile-card--btn" onClick={() => navigate('/profile')}>
          <div className="profile-card__avatar">
            {user?.avatar ? <img src={user.avatar} alt="" /> : (user?.name?.slice(0, 1) ?? t('م'))}
          </div>
          <div className="profile-card__text">
            <h2>{user?.name}</h2>
            <p className="handle" dir="ltr">@{user?.username}</p>
            <span className="profile-card__verified"><Icon name="id" size={13} /> {user?.countryCode ? `سائح · ${user.countryCode}` : t('مسجّل بالرقم القومي {0}', { 0: maskedId })}</span>
          </div>
          <div className="profile-card__points">
            <strong>{formatNum(points)}</strong>
            <span>{t('نقطة')}</span>
          </div>
        </button>

        <section className="section">
          <div className="section__head"><h2>{t('روابط سريعة')}</h2></div>
          <div className="list">
            <button type="button" className="row" onClick={() => navigate('/profile')}>
              <span className="row__icon"><Icon name="user" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('ملفي الشخصي')}</span>
                <span className="row__meta">{t('الصورة، النبذة، وبيانات الحساب')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/family')}>
              <span className="row__icon"><Icon name="hands" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('عيلتي')}</span>
                <span className="row__meta">{t('ربط العيلة، مكانهم على الخريطة، ودرجات الأولاد')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/initiatives')}>
              <span className="row__icon"><Icon name="sparkles" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('مبادرة النظافة')}</span>
                <span className="row__meta">{t('قبل وبعد وفيديو، والنقاط بعد المراجعة')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/suggestions')}>
              <span className="row__icon"><Icon name="idea" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('اقتراحات المواطنين')}</span>
                <span className="row__meta">{t('اقترح تطوير منطقتك وادعم اقتراحات غيرك')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/ration')}>
              <span className="row__icon"><Icon name="bread" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('البطاقة التموينية')}</span>
                <span className="row__meta">{t('رصيد النقاط، العيش المتبقي، وسجل المشتريات')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/bills')}>
              <span className="row__icon"><Icon name="receipt" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('الفواتير')}</span>
                <span className="row__meta">{t('غاز ومياه وكهرباء ومصاريف مدرسة (دفع محاكاة)')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/tourist')}>
              <span className="row__icon"><Icon name="map" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('دليل السياحة')}</span>
                <span className="row__meta">{t('معالم مصر ومطاعمها وفنادقها، عربي وإنجليزي وفرنسي')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/support')}>
              <span className="row__icon"><Icon name="hands" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('الدعم')}</span>
                <span className="row__meta">{t('اسأل أو اشتكي، وفريق الدعم بيرد عليك')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/agencies')}>
              <span className="row__icon"><Icon name="phone" size={19} /></span>
              <span className="row__text"><span className="row__title">{t('دليل الجهات')}</span><span className="row__meta">{t('أرقام الجهات والخدمات في مصر')}</span></span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/ministries')}>
              <span className="row__icon"><Icon name="globe" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('مواقع الوزارات')}</span>
                <span className="row__meta">{t('اللينك الرسمي لكل وزارة، بيفتح في تاب جديد')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/updates')}>
              <span className="row__icon"><Icon name="sparkles" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('تحديثات الموقع')}</span>
                <span className="row__meta">{t('كل اللي اتغير في التطبيق، بتاريخه')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/privacy')}>
              <span className="row__icon"><Icon name="lock" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('سياسة الخصوصية')}</span>
                <span className="row__meta">{t('إيه اللي بنجمعه عنك ومين بيشوفه')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/terms')}>
              <span className="row__icon"><Icon name="file" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('الشروط والأحكام')}</span>
                <span className="row__meta">{t('شروط استخدام التطبيق')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
            <button type="button" className="row" onClick={() => navigate('/settings')}>
              <span className="row__icon"><Icon name="eye" size={19} /></span>
              <span className="row__text">
                <span className="row__title">{t('الإعدادات')}</span>
                <span className="row__meta">{t('الحركة، الإشعارات، اللغة، الخصوصية، والأجهزة')}</span>
              </span>
              <Icon name="chevron-left" size={18} />
            </button>
          </div>
        </section>

        {user?.role === 'staff' && (
          <button type="button" className="staff-banner" onClick={() => navigate('/staff')}>
            <span className="staff-banner__icon"><Icon name="badge" size={20} /></span>
            <span>
              <strong>{t('لوحة الموظف')}</strong>
              <small>{t('شوف بلاغات القطاع بتاعك وحلها')}</small>
            </span>
            <Icon name="chevron-left" size={18} />
          </button>
        )}

        {MENU_GROUPS.map((group) => (
          <section key={group.title} className="section">
            <div className="section__head"><h2>{t(group.title)}</h2></div>
            <div className="list">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="row"
                  onClick={() => navigate(item.to ?? `/soon/${item.id}`)}
                >
                  <span className="row__icon"><Icon name={item.icon} size={19} /></span>
                  <span className="row__text">
                      <span className="row__title">{t(item.title)}</span>
                    <span className="row__meta">{t(item.desc)}</span>
                  </span>
                  {/* شريحة «قريبًا» للبند اللي لسه مش مبني بس (من غير مسار) */}
                  {!item.to && <span className="chip chip--soon">{t('قريبًا')}</span>}
                </button>
              ))}
            </div>
          </section>
        ))}

        <section className="section">
          <div className="section__head"><h2>{t('أرقام الطوارئ')}</h2></div>
          <div className="list">
            {EMERGENCY.map((e) => (
              <a key={e.serviceId} href={`tel:${e.number}`} className="row">
                <span className="row__icon"><Icon name={e.icon} size={19} /></span>
                <span className="row__text">
                  <span className="row__title">{t(e.name)}</span>
                  <span className="row__meta">{t('اتصال مباشر')}</span>
                </span>
                <span className="row__points">{e.number}</span>
              </a>
            ))}
          </div>
        </section>

        <button type="button" className="btn btn--danger btn--block" onClick={logout}>
          <Icon name="logout" size={18} />{t('تسجيل الخروج')}</button>

        <p className="footnote">{t('لازم — نسخة تجريبية 1.0 · مبادرة مصر الرقمية')}</p>
      </main>

      <BottomNav />
    </div>
  )
}
