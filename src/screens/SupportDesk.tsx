// مكتب الدعم: كل تذاكر المواطنين، والدعم يفتح التذكرة ويرد أو يقفلها.
// رد الدعم ببلاش؛ الـ3 نقاط على رسالة المواطن بس.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { MessageComposer } from '../components/MessageComposer'
import { RichText } from '../components/RichText'
import { api, type Ticket } from '../api'
import { formatNum, timeAgo, useApp } from '../store'

const STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: 'مستنية رد', cls: 'review' },
  answered: { label: 'اترد عليها', cls: 'resolved' },
  closed: { label: 'مقفولة', cls: 'soon' },
}

export function SupportDeskScreen() {
  const { user, signOut } = useApp()
  const navigate = useNavigate()
  const [items, setItems] = useState<Ticket[]>([])
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'open' | 'answered' | 'closed'>('all')
  const [active, setActive] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const clientId = useRef(crypto.randomUUID())

  const load = () => api.support().then((r) => setItems(r.items)).catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  const shown = items.filter((t) => (filter === 'all' ? true : t.status === filter))
  const ticket = items.find((t) => t.id === active) ?? null

  async function send() {
    if (!ticket) return
    setBusy(true)
    setError('')
    try {
      const res = await api.replyTicket(ticket.id, reply)
      setItems((prev) => prev.map((t) => (t.id === ticket.id ? res.ticket : t)))
      setReply('')
      clientId.current = crypto.randomUUID()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function close(id: string) {
    setBusy(true)
    try {
      const res = await api.closeTicket(id)
      setItems((prev) => prev.map((t) => (t.id === id ? res.ticket : t)))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen dash dash--support">
      <header className="dash-head dash-head--support">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="hands" size={20} /></span>
          <div className="dash-head__id">
            <strong>{user?.name}</strong>
            <span>فريق الدعم · مكتب التذاكر</span>
          </div>
          <button type="button" className="icon-btn icon-btn--glass" aria-label="خروج" onClick={() => { signOut(); navigate('/login') }}>
            <Icon name="logout" size={18} />
          </button>
        </div>
        <div className="dash-stats dash-stats--4">
          <div><strong>{items.filter((t) => t.status === 'open').length}</strong><span>مستنية رد</span></div>
          <div><strong>{items.filter((t) => t.status === 'answered').length}</strong><span>اترد عليها</span></div>
          <div><strong>{items.filter((t) => t.status === 'closed').length}</strong><span>مقفولة</span></div>
          <div><strong>{formatNum(items.length)}</strong><span>إجمالي</span></div>
        </div>
      </header>

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}

        <div className="chips-row" style={{ marginBottom: 12 }}>
          {([['all', 'الكل'], ['open', 'مستنية رد'], ['answered', 'اترد عليها'], ['closed', 'مقفولة']] as const).map(([id, label]) => (
            <button key={id} type="button" className={'chip chip--filter' + (filter === id ? ' is-active' : '')} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>

        {shown.length === 0 && <p className="empty">مفيش تذاكر في الفلتر ده.</p>}

        <div className="list">
          {shown.map((t) => {
            const status = STATUS[t.status] ?? STATUS.open
            return (
              <button key={t.id} type="button" className="row" onClick={() => { setActive(t.id); setReply('') }}>
                <span className="row__icon"><Icon name="mail" size={18} /></span>
                <span className="row__text">
                  <span className="row__title">{t.subject}</span>
                  <span className="row__meta">{t.ownerName} · {t.category} · {timeAgo(t.updatedAt)}</span>
                </span>
                <span className={'chip chip--' + status.cls}>{status.label}</span>
              </button>
            )
          })}
        </div>
      </main>

      {ticket && (
        <div className="sheet-backdrop" onClick={() => setActive(null)}>
          <div className="sheet sheet--tall" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head">
              <h3>{ticket.subject}</h3>
              <button type="button" className="icon-btn" aria-label="إغلاق" onClick={() => setActive(null)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="sheet__body">
              <p className="sheet__note">{ticket.ownerName} · {ticket.category} · {ticket.messages.length} رسالة</p>

              <div className="ticket__thread">
                {ticket.messages.map((m) => (
                  <div key={m.id} className={'msg msg--' + m.from}>
                    <div className="msg__head">
                      <strong>{m.authorName}</strong>
                      <span>{timeAgo(m.at)}</span>
                    </div>
                    <div className="msg__bubble"><RichText text={m.text} /></div>
                  </div>
                ))}
              </div>

              {ticket.status !== 'closed' ? (
                <>
                  <MessageComposer
                    value={reply}
                    onChange={setReply}
                    onSend={send}
                    busy={busy}
                    sendLabel="ابعت الرد"
                    placeholder="اكتب ردك للمواطن…"
                  />
                  <button type="button" className="btn btn--ghost btn--block btn--sm" disabled={busy} onClick={() => close(ticket.id)}>
                    <Icon name="check" size={16} /> اقفل التذكرة
                  </button>
                </>
              ) : (
                <p className="ticket__closed">التذكرة مقفولة.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
