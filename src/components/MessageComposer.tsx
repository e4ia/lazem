// مربع كتابة الرسالة: شريط تنسيق فوقه، عدّاد حروف، ومعاينة حية تحته
// بتشتغل بنفس محرّك العرض اللي بيرسم الرسايل المستلمة، فاللي بتشوفه هو اللي بيتبعت.

import { useRef, useState } from 'react'
import { Icon } from './Icon'
import { RichText, TOOLS, applyTool, MAX_MESSAGE } from './RichText'
import { t } from '../i18n'

type Props = {
  value: string
  onChange: (v: string) => void
  onSend: () => void
  busy?: boolean
  sendLabel?: string
  /** تكلفة الرسالة بالنقاط (للمواطن) */
  cost?: number
  points?: number
  placeholder?: string
}

export function MessageComposer({
  value, onChange, onSend, busy, sendLabel = t('إرسال'), cost, points, placeholder = t('اكتب رسالتك…'),
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [showPreview, setShowPreview] = useState(true)

  const left = MAX_MESSAGE - value.length
  const tooLong = left < 0
  const noPoints = typeof cost === 'number' && typeof points === 'number' && points < cost
  const disabled = busy || !value.trim() || tooLong || noPoints

  function tool(id: string) {
    const t = TOOLS.find((x) => x.id === id)
    if (!t) return
    const next = applyTool(ref.current, t, value)
    onChange(next.text)
    requestAnimationFrame(() => {
      const el = ref.current
      if (!el) return
      el.focus()
      el.setSelectionRange(next.caret, next.caret)
    })
  }

  return (
    <div className="composer">
      <div className="composer__tools" role="toolbar" aria-label={t('تنسيق الرسالة')}>
        {TOOLS.map((t) => (
          <button key={t.id} type="button" className="composer__tool" title={t.title} aria-label={t.title} onClick={() => tool(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <textarea
        ref={ref}
        className={'composer__input' + (tooLong ? ' has-error' : '')}
        value={value}
        placeholder={placeholder}
        rows={3}
        maxLength={MAX_MESSAGE + 200}
        onChange={(e) => onChange(e.target.value)}
      />

      <div className="composer__meta">
        <span className={left < 0 ? 'is-error' : left < 60 ? 'is-warn' : ''}>
          {t('{0} / {1} حرف', { 0: value.length, 1: MAX_MESSAGE })}
        </span>
        {typeof cost === 'number' && (
          <span className="composer__cost">
            <Icon name="star" size={12} /> {t('كل رسالة بـ {0} نقاط · رصيدك {1}', { 0: cost, 1: points ?? 0 })}
          </span>
        )}
        <button type="button" className="link-more" onClick={() => setShowPreview((v) => !v)}>
          {showPreview ? t('إخفاء المعاينة') : t('معاينة')}
        </button>
      </div>

      {showPreview && value.trim() && (
        <div className="composer__preview">
          <span className="composer__preview-label">{t('معاينة')}</span>
          <RichText text={value} />
        </div>
      )}

      {noPoints && (
        <p className="alert alert--error">رصيدك مش كفاية للرسالة دي. محتاج {cost} نقاط على الأقل.</p>
      )}
      {tooLong && <p className="alert alert--error">{t('الرسالة أطول من {0} حرف (بالمسافات).', { 0: MAX_MESSAGE })}</p>}

      <button type="button" className="btn btn--primary btn--block" disabled={disabled} onClick={onSend}>
        <Icon name="send" size={18} /> {busy ? t('بيبعت…') : sendLabel}
      </button>
    </div>
  )
}
