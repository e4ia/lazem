// اختصارات الكيبورد للديسكتوب: بنسمع للكيبورد على مستوى الصفحة،
// وبنسيب الكتابة في الخانات لوحدها (لو بتكتب في بحث أو رسالة الاختصارات مش بتشتغل).
// ? بيفتح الجدول اللي فيه كل الاختصارات — عشان محدش يحتاج يحفظهم.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import { useTheme } from '../theme'
import { t } from '../i18n'
import { useApp } from '../store'

export const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['/'], label: 'البحث في كل حاجة' },
  { keys: ['?'], label: 'جدول الاختصارات ده' },
  { keys: ['Ctrl', '/'], label: 'جدول الاختصارات من أي مكان' },
  { keys: ['G', 'H'], label: 'الرئيسية' },
  { keys: ['G', 'R'], label: 'بلاغاتي' },
  { keys: ['G', 'W'], label: 'المحفظة' },
  { keys: ['G', 'M'], label: 'القائمة' },
  { keys: ['N'], label: 'الإشعارات' },
  { keys: ['D'], label: 'تبديل الوضع الليلي' },
  { keys: ['Esc'], label: 'قفل النافذة أو الرجوع' },
]

// لو المستخدم بيكتب في خانة، الاختصارات لازم تقف
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

export function Shortcuts({ open, onOpen, onClose }: { open: boolean; onOpen: () => void; onClose: () => void }) {
  const navigate = useNavigate()
  const { toggle } = useTheme()
  const { user } = useApp()
  const [waitingG, setWaitingG] = useState(false)

  // الإعدادات بتطلب فتح الجدول من مكان تاني
  useEffect(() => {
    const onAsk = () => onOpen()
    window.addEventListener('lazem:shortcuts', onAsk)
    return () => window.removeEventListener('lazem:shortcuts', onAsk)
  }, [onOpen])

  useEffect(() => {
    if (!user) return

    function onKey(e: KeyboardEvent) {
      // Ctrl (أو Cmd على الماك) + / بيفتح جدول الاختصارات
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault()
        onOpen()
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const typing = isTyping(e.target)

      if (e.key === 'Escape') {
        if (open) { e.preventDefault(); onClose() }
        return
      }
      if (typing) return

      if (e.key === '?') { e.preventDefault(); onOpen(); return }
      if (e.key === '/') { e.preventDefault(); navigate('/search'); return }
      if (e.key.toLowerCase() === 'n') { e.preventDefault(); navigate('/notifications'); return }
      if (e.key.toLowerCase() === 'd') { e.preventDefault(); toggle(); return }

      const key = e.key.toLowerCase()
      if (key === 'g') {
        setWaitingG(true)
        window.setTimeout(() => setWaitingG(false), 900)
        return
      }
      if (waitingG) {
        const map: Record<string, string> = { h: '/home', r: '/reports', w: '/wallet', m: '/menu' }
        if (map[key]) {
          e.preventDefault()
          navigate(map[key])
          setWaitingG(false)
        }
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, toggle, user, waitingG, open, onOpen, onClose])

  if (!open) return null

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={t('اختصارات الكيبورد')}>
      <div className="sheet sheet--shortcuts" onClick={(e) => e.stopPropagation()}>
        <div className="sheet__head">
          <h3><Icon name="id" size={17} /> {t('اختصارات الكيبورد')}</h3>
          <button type="button" className="icon-btn icon-btn--light" onClick={onClose} aria-label={t('إغلاق')}>
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="sheet__body">
          <p className="set-row__hint">{t('الاختصارات شغالة على الكيبورد بس، وبتقف لوحدها لو بتكتب في خانة.')}</p>
          <ul className="shortcut-list">
            {SHORTCUTS.map((item) => (
              <li key={item.label}>
                <span>{t(item.label)}</span>
                <span className="shortcut-list__keys">
                  {item.keys.map((k) => <kbd key={k}>{k}</kbd>)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
