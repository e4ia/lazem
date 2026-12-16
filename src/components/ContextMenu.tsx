// قائمة كليك يمين خاصة بالتطبيق: بنمنع قائمة المتصفح ونعرض بدالها حاجات مفيدة.
// في خانات الكتابة (input / textarea) بنسيب قائمة المتصفح زي ما هي،
// لأن المستخدم محتاج «لصق» و«تحديد الكل» بتاعة النظام.

import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import { t } from '../i18n'
import { useTheme } from '../theme'

type Pos = { x: number; y: number; link?: string; selection?: string }

const IGNORE = 'input, textarea, [contenteditable="true"]'

export function ContextMenu({ onShowShortcuts }: { onShowShortcuts: () => void }) {
  const [pos, setPos] = useState<Pos | null>(null)
  const [copied, setCopied] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { toggle, dark } = useTheme()

  useEffect(() => {
    function onContext(e: MouseEvent) {
      const target = e.target as HTMLElement
      if (target.closest(IGNORE)) return // خانات الكتابة ليها قائمة المتصفح
      e.preventDefault()
      const anchor = target.closest('a') as HTMLAnchorElement | null
      const selection = window.getSelection()?.toString().trim() ?? ''
      setCopied('')
      setPos({
        x: Math.min(e.clientX, window.innerWidth - 240),
        y: Math.min(e.clientY, window.innerHeight - 300),
        link: anchor?.href,
        selection: selection || undefined,
      })
    }
    function close() { setPos(null) }
    window.addEventListener('contextmenu', onContext)
    window.addEventListener('click', close)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('contextmenu', onContext)
      window.removeEventListener('click', close)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('keydown', close)
    }
  }, [])

  if (!pos) return null

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
    } catch {
      setCopied(t('المتصفح منع النسخ'))
    }
  }

  const items = [
    pos.selection && {
      icon: 'file', label: t('انسخ «{0}»', { 0: pos.selection.slice(0, 22) + (pos.selection.length > 22 ? '…' : '') }),
      run: () => copy(pos.selection!, t('اتنسخ')),
    },
    pos.link && {
      icon: 'arrow-out', label: t('افتح اللينك في تاب جديد'),
      run: () => window.open(pos.link!, '_blank', 'noopener,noreferrer'),
    },
    pos.link && { icon: 'file', label: t('انسخ اللينك'), run: () => copy(pos.link!, t('اتنسخ')) },
    !pos.link && { icon: 'file', label: t('انسخ رابط الصفحة'), run: () => copy(window.location.href, t('اتنسخ')) },
    { icon: dark ? 'sun' : 'moon', label: dark ? t('الوضع النهاري') : t('الوضع الليلي'), run: toggle },
    { icon: 'id', label: t('اختصارات الكيبورد'), run: onShowShortcuts },
    { icon: 'chevron-right', label: t('رجوع'), run: () => navigate(-1) },
    { icon: 'home', label: t('الرئيسية'), run: () => navigate('/home') },
  ].filter(Boolean) as { icon: string; label: string; run: () => void }[]

  return (
    <div className="ctx" style={{ left: pos.x, top: pos.y }} role="menu" aria-label={t('قائمة سريعة')}>
      {items.map((item) => (
        <button key={item.label} type="button" role="menuitem" className="ctx__item" onClick={() => { item.run(); setPos(null) }}>
          <Icon name={item.icon} size={16} />
          <span>{item.label}</span>
        </button>
      ))}
      {copied && <span className="ctx__toast">{copied}</span>}
      <span className="ctx__hint" dir="ltr">{location.pathname}</span>
    </div>
  )
}
