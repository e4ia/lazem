// الدعم من جوه التطبيق: المواطن يفتح تذكرة أو يرد على تذكرة قديمة، والدعم بيرد.
// كل رسالة من المواطن بتكلف 3 نقاط وأقصى طول 1000 حرف — مكتوبة في المربع نفسه.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { MessageComposer } from '../components/MessageComposer'
import { RichText } from '../components/RichText'
import { api, type Ticket } from '../api'
import { formatNum, timeAgo, useApp } from '../store'
import { t } from '../i18n'

import economy from '../shared/economy.json'

const COST = economy.supportMessage

const STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: 'مستنية رد', cls: 'review' },
  answered: { label: 'اترد عليها', cls: 'resolved' },
  closed: { label: 'مقفولة', cls: 'soon' },
}

const CATEGORIES = ['بلاغات', 'نقاط ومكافآت', 'البطاقة التموينية', 'الفواتير', 'الحساب والدخول', 'استفسار عام']

export function SupportScreen() {
  const navigate = useNavigate()
  const { points, refresh } = useApp()
  const [items, setItems] = useState<Ticket[]>([])
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState<string | null>(null)

  // فورم تذكرة جديدة
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [text, setText] = useState('')
  const clientId = useRef(crypto.randomUUID())

  // رد على تذكرة
  const [replyFor, setReplyFor] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const replyClientId = useRef(crypto.randomUUID())

  const load = () => api.support().then((r) => setItems(r.items)).catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  async function create() {
    setBusy(true)
    setError('')
    try {
      const res = await api.createTicket({ subject, category, text })
      setItems((prev) => [res.ticket, ...prev])
      setToast('وصلت للدعم — الرد هيظهر هنا.')
      setSubject('')
      setText('')
      clientId.current = crypto.randomUUID()
      await refresh()
      setTimeout(() => setToast(''), 3500)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function sendReply(id: string) {
    setBusy(true)
    setError('')
    try {
      const res = await api.replyTicket(id, reply)
      setItems((prev) => prev.map((tk) => (tk.id === id ? res.ticket : tk)))
      setReply('')
      setReplyFor(null)
      replyClientId.current = crypto.randomUUID()
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('الدعم')} subtitle={t('اسأل أو اشتكي، وفريق الدعم بيرد عليك هنا')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {toast && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {toast}</p>}

        <section className="section">
          <div className="section__head"><h2>{t('تذكرة جديدة')}</h2><span className="section__hint">{t('{0} نقاط للرسالة', { 0: formatNum(COST) })}</span></div>

          <label className="field">
            <span className="field__label">{t('الموضوع')}</span>
            <span className="field__box">
              <input value={subject} maxLength={120} placeholder={t('اكتب الموضوع في سطر')} onChange={(e) => setSubject(e.target.value)} />
            </span>
          </label>

          <div className="chips-row" style={{ marginBottom: 12 }}>
            {CATEGORIES.map((c) => (
              <button key={c} type="button" className={'chip chip--filter' + (category === c ? ' is-active' : '')} onClick={() => setCategory(c)}>
                {t(c)}
              </button>
            ))}
          </div>

          <MessageComposer
            value={text}
            onChange={setText}
            onSend={create}
            busy={busy}
            sendLabel={t('ابعت للتذكرة')}
            cost={COST}
            points={points}
            placeholder={t('اكتب تفاصيل المشكلة… تقدر تنسّق النص من الشريط اللي فوق')}
          />
        </section>

        <section className="section">
          <div className="section__head"><h2>{t('تذاكري')}</h2><span className="count-pill">{items.length}</span></div>
          {items.length === 0 && <p className="empty">{t('مفيش تذاكر لسه.')}</p>}

          <div className="list">
            {items.map((tk) => {
              const status = STATUS[tk.status] ?? STATUS.open
              const expanded = open === tk.id
              return (
                <div key={tk.id} className="ticket">
                  <button type="button" className="ticket__head" onClick={() => setOpen(expanded ? null : tk.id)}>
                    <span className="row__icon"><Icon name="mail" size={18} /></span>
                    <span className="row__text">
                      <span className="row__title">{tk.subject}</span>
                      <span className="row__meta">{t(tk.category)} · {timeAgo(tk.updatedAt)} · {tk.messages.length} رسالة</span>
                    </span>
                    <span className={'chip chip--' + status.cls}>{t(status.label)}</span>
                  </button>

                  {expanded && (
                    <div className="ticket__body">
                      {tk.messages.map((m) => (
                        <div key={m.id} className={'msg msg--' + m.from}>
                          <div className="msg__head">
                            <strong>{m.authorName}</strong>
                            <span>{timeAgo(m.at)}</span>
                          </div>
                          <div className="msg__bubble">
                            <RichText text={m.text} />
                          </div>
                        </div>
                      ))}

                      {tk.status !== 'closed' && (
                        replyFor === tk.id ? (
                          <MessageComposer
                            value={reply}
                            onChange={setReply}
                            onSend={() => sendReply(tk.id)}
                            busy={busy}
                            sendLabel={t('ابعت الرد')}
                            cost={COST}
                            points={points}
                            placeholder={t('اكتب ردك…')}
                          />
                        ) : (
                          <button type="button" className="btn btn--ghost btn--block btn--sm" onClick={() => { setReplyFor(tk.id); setReply('') }}>
                            <Icon name="send" size={16} /> رد على التذكرة ({COST} نقاط)
                          </button>
                        )
                      )}
                      {tk.status === 'closed' && <p className="ticket__closed">{t('التذكرة مقفولة. لو محتاج حاجة، افتح تذكرة جديدة.')}</p>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <p className="tour-note">
          <Icon name="info" size={14} /> كل رسالة بتتكلف {COST} نقاط، ورصيدك الحالي {formatNum(points)} نقطة. الحد الأقصى للرسالة 1000 حرف
          بالمسافات. النسخة دي بتسجل الرسايل في التطبيق نفسه، ومفيش إيميل أو واتساب بيتبعت.
        </p>
      </main>

      <BottomNav />
    </div>
  )
}
