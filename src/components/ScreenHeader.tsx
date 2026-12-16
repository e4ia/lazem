// هيدر داخلي بسيط: زر رجوع + عنوان + عنصر اختياري على الشمال.

import { useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { t } from '../i18n'

export function ScreenHeader({
  title,
  subtitle,
  action,
  onBack,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  onBack?: () => void
}) {
  const navigate = useNavigate()
  return (
    <header className="screen-header">
      <button
        type="button"
        className="icon-btn"
        onClick={() => (onBack ? onBack() : navigate(-1))}
        aria-label={t('رجوع')}
      >
        <Icon name="chevron-right" size={20} />
      </button>
      <div className="screen-header__text">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action ?? <span className="icon-btn icon-btn--ghost" />}
    </header>
  )
}
