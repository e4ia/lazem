// شريط التنقل السفلي — أربع شاشات أساسية، بنفس عائلة الأيقونات.

import { NavLink } from 'react-router-dom'
import { Icon } from './Icon'
import { t } from '../i18n'

const TABS = [
  { to: '/home', label: t('الرئيسية'), icon: 'home' },
  { to: '/reports', label: t('بلاغاتي'), icon: 'file' },
  { to: '/wallet', label: t('المحفظة'), icon: 'wallet' },
  { to: '/menu', label: t('القائمة'), icon: 'menu' },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label={t('التنقل الرئيسي')}>
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) => 'bottom-nav__item' + (isActive ? ' is-active' : '')}
        >
          <span className="bottom-nav__icon">
            <Icon name={tab.icon} size={22} />
          </span>
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
