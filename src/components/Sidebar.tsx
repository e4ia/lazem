// الشريط الجانبي: تنقّل التابلت والديسكتوب بدل الشريط السفلي، وفيه البحث
// واللغة والوضع الليلي والاختصارات — كله في مكان واحد ظاهر.
// على الموبايل مش بيظهر خالص (الـ CSS بيخفيه) والتطبيق بيرجع للشريط السفلي.

import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import { LogoBadge } from './Logo'
import { LANGS, t, useI18n } from '../i18n'
import { useTheme, type ThemeMode } from '../theme'
import { formatNum, useApp } from '../store'

const MAIN = [
  { to: '/home', label: 'الرئيسية', icon: 'home', key: 'G H' },
  { to: '/reports', label: 'بلاغاتي', icon: 'file', key: 'G R' },
  { to: '/wallet', label: 'المحفظة', icon: 'wallet', key: 'G W' },
  { to: '/notifications', label: 'الإشعارات', icon: 'bell', key: 'N' },
  { to: '/search', label: 'البحث', icon: 'search', key: '/' },
  { to: '/menu', label: 'القائمة', icon: 'menu', key: 'G M' },
]

const MORE = [
  { to: '/ministries', label: 'مواقع الوزارات', icon: 'globe' },
  { to: '/support', label: 'الدعم', icon: 'hands' },
  { to: '/updates', label: 'تحديثات الموقع', icon: 'sparkles' },
  { to: '/account/security', label: 'أمان الحساب', icon: 'lock' },
  { to: '/settings', label: 'الإعدادات', icon: 'eye' },
]

const DASHBOARDS: Record<string, { to: string; label: string; icon: string }> = {
  staff: { to: '/staff', label: 'لوحة الموظف', icon: 'briefcase' },
  dev: { to: '/dashboard/dev', label: 'صفحة المطوّر', icon: 'laptop' },
  support: { to: '/dashboard/support', label: 'مكتب الدعم', icon: 'hands' },
  committee: { to: '/dashboard/committee', label: 'لجنة المراقبة', icon: 'shield' },
}

const THEMES: { id: ThemeMode; label: string; icon: string }[] = [
  { id: 'light', label: 'نهاري', icon: 'sun' },
  { id: 'dark', label: 'ليلي', icon: 'moon' },
  { id: 'auto', label: 'زي الجهاز', icon: 'refresh' },
]

export function Sidebar({ onShowShortcuts }: { onShowShortcuts: () => void }) {
  const { user, points, notifications, signOut, setLanguage } = useApp()
  const { lang } = useI18n()
  const { mode, setMode } = useTheme()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  if (!user) return null

  const unread = notifications.filter((n) => !n.read).length
  const dashboard = DASHBOARDS[user.role]

  function submitSearch(e: React.FormEvent) {
    e.preventDefault()
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <aside className="sidebar" aria-label={t('التنقل الرئيسي')}>
      <div className="sidebar__brand">
        <LogoBadge size={34} />
        <div>
          <strong>{t('لازم')}</strong>
          <span>{t('كل خدمات مصر.. في مكان واحد')}</span>
        </div>
      </div>

      <form className="sidebar__search" onSubmit={submitSearch} role="search">
        <Icon name="search" size={17} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('ابحث عن خدمة، جهة، أو معلم')}
          aria-label={t('البحث')}
        />
        <kbd>/</kbd>
      </form>

      <nav className="sidebar__nav">
        {MAIN.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => 'sidebar__item' + (isActive ? ' is-active' : '')}
          >
            <Icon name={item.icon} size={19} />
            <span>{t(item.label)}</span>
            {item.to === '/notifications' && unread > 0 && <em className="sidebar__badge">{formatNum(unread)}</em>}
            <kbd>{item.key}</kbd>
          </NavLink>
        ))}

        {dashboard && (
          <NavLink to={dashboard.to} className={({ isActive }) => 'sidebar__item' + (isActive ? ' is-active' : '')}>
            <Icon name={dashboard.icon} size={19} />
            <span>{t(dashboard.label)}</span>
          </NavLink>
        )}

        <div className="sidebar__divider" />

        {MORE.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => 'sidebar__item' + (isActive ? ' is-active' : '')}
          >
            <Icon name={item.icon} size={19} />
            <span>{t(item.label)}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__settings">
        <div className="sidebar__seg" role="group" aria-label={t('اللغة')}>
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={'sidebar__segbtn' + (lang === l.id ? ' is-active' : '')}
              onClick={() => setLanguage(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="sidebar__seg" role="group" aria-label={t('الوضع الليلي')}>
          {THEMES.map((th) => (
            <button
              key={th.id}
              type="button"
              className={'sidebar__segbtn' + (mode === th.id ? ' is-active' : '')}
              onClick={() => setMode(th.id)}
              title={t(th.label)}
            >
              <Icon name={th.icon} size={14} />
            </button>
          ))}
        </div>
        <button type="button" className="sidebar__link" onClick={onShowShortcuts}>
          <Icon name="id" size={16} />
          <span>{t('اختصارات الكيبورد')}</span>
          <kbd>?</kbd>
        </button>
      </div>

      <div className="sidebar__user">
        <span className="sidebar__avatar">{user.avatar ? <img src={user.avatar} alt="" /> : user.name.slice(0, 1)}</span>
        <div className="sidebar__usertext">
          <strong>{user.name}</strong>
          <span dir="ltr">@{user.username}</span>
        </div>
        <span className="sidebar__points"><Icon name="star" size={13} /> {formatNum(points)}</span>
        <button type="button" className="icon-btn" aria-label={t('تسجيل الخروج')} onClick={() => { void signOut(); navigate('/login', { replace: true }) }}>
          <Icon name="logout" size={17} />
        </button>
      </div>
    </aside>
  )
}
