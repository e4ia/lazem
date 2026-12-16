// اقتراحات المواطنين لتطوير المنطقة: الفكرة إن «المصريين يبقوا شبه نواب» —
// تقترح مكان وتفاصيله، تشوف اقتراحات غيرك، وتدعم اللي يعجبك.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type Suggestion } from '../api'
import { formatNum, timeAgo } from '../store'
import { fileToDataUrl } from '../image'
import { t } from '../i18n'

const STATUS: Record<string, string> = { open: 'مفتوح للدعم', review: 'تحت المراجعة', approved: 'معتمد' }

export function SuggestionsScreen() {
  const navigate = useNavigate()
  const [items, setItems] = useState<Suggestion[]>([])
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')

  const load = () => api.suggestions().then((r) => setItems(r.items)).catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  async function support(sg: Suggestion) {
    try {
      const res = await api.supportSuggestion(sg.id)
      setItems((prev) => prev.map((x) => (x.id === sg.id ? res.suggestion : x)))
      setToast('اتسجل دعمك للاقتراح.')
      setTimeout(() => setToast(''), 2200)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('اقتراحات المواطنين')} subtitle={t('اقترح لتطوير منطقتك ودعم اقتراحات غيرك')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {toast && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {toast}</p>}

        <p className="tour-note">
          <Icon name="idea" size={14} />{t('الفكرة: المواطن يقترح تطوير في منطقته بصورته وتفاصيله، والناس تدعم، والاقتراح اللي يوصل لدعم كفاية بيتحوّل لخطة عند الجهة.')}</p>

        <button type="button" className="btn btn--primary btn--block" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} />{t('اقترح تطوير')}</button>

        <section className="section">
          <div className="section__head">
            <h2>{t('اقتراحات الناس')}</h2>
            <span className="count-pill">{items.length}</span>
          </div>
          <div className="list">
            {items.map((sg) => (
              <article className="sug-card" key={sg.id}>
                {sg.photo && <img className="sug-card__photo" src={sg.photo} alt="" />}
                <div className="sug-card__head">
                  <span className="sug-card__title">{sg.title}</span>
                  <span className={'chip ' + (sg.status === 'approved' ? 'chip--resolved' : sg.status === 'review' ? 'chip--processing' : 'chip--soon')}>
                    {t(STATUS[sg.status] ?? sg.status)}
                  </span>
                </div>
                <p className="sug-card__meta">
                  <Icon name="pin" size={12} /> {sg.place} · {sg.authorName} · {timeAgo(sg.createdAt)}
                  {sg.mine && <span className="sug-card__mine">{t('اقتراحك')}</span>}
                </p>
                <p className="sug-card__body">{sg.description}</p>
                <div className="sug-card__foot">
                  <span className="sug-card__count">
                    <Icon name="hands" size={14} /> {t('{0} دعم', { 0: formatNum(sg.supports) })}
                  </span>
                  <button
                    type="button"
                    className={'btn btn--sm ' + (sg.supportedByMe ? 'btn--ghost' : 'btn--soft')}
                    disabled={sg.mine || sg.supportedByMe || busy}
                    onClick={() => support(sg)}
                  >
                    {sg.mine ? t('اقتراحك انت') : sg.supportedByMe ? t('بتدعمه') : t('أدعم الاقتراح')}
                  </button>
                </div>
              </article>
            ))}
            {items.length === 0 && !error && <p className="empty">{t('مفيش اقتراحات لسه — ابدأ انت بأول واحد.')}</p>}
          </div>
        </section>
      </main>

      {adding && (
        <AddSuggestion
          onClose={() => setAdding(false)}
          onDone={() => { setAdding(false); setToast('اقتراحك اتسجل وظهر للناس.'); setTimeout(() => setToast(''), 2400); load() }}
          busy={busy}
          setBusy={setBusy}
        />
      )}

      <BottomNav />
    </div>
  )
}

function AddSuggestion({
  onClose, onDone, busy, setBusy,
}: { onClose: () => void; onDone: () => void; busy: boolean; setBusy: (v: boolean) => void }) {
  const [title, setTitle] = useState('')
  const [place, setPlace] = useState('')
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)

  async function pick(file: File | undefined) {
    if (!file) return
    try {
      setPhoto(await fileToDataUrl(file, 800))
    } catch {
      setError(t('مش قادر أقرأ الصورة، جرّب صورة تانية.'))
    }
  }

  async function submit() {
    setBusy(true)
    setError('')
    try {
      await api.createSuggestion({ title, place, description, photo })
      onDone()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet__head">
          <h3>{t('اقتراح تطوير')}</h3>
          <button type="button" className="icon-btn icon-btn--light" onClick={onClose} aria-label={t('إغلاق')}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="sheet__body">
          <label className="field">
            <span className="field__label">{t('عنوان الاقتراح')}</span>
            <div className="field__box">
              <input value={title} maxLength={70} placeholder={t('مثال: ممشى آمن للمترو')} onChange={(e) => setTitle(e.target.value)} />
            </div>
          </label>

          <label className="field">
            <span className="field__label">{t('المكان')}</span>
            <div className="field__box">
              <Icon name="pin" size={17} className="field__icon" />
              <input value={place} maxLength={60} placeholder={t('الشارع أو المنطقة')} onChange={(e) => setPlace(e.target.value)} />
            </div>
          </label>

          <label className="field">
            <span className="field__label">{t('التفاصيل')}</span>
            <div className="field__box field__box--area">
              <textarea
                value={description}
                maxLength={500}
                rows={4}
                placeholder={t('إيه المشكلة، وإيه اللي تقترحه بالظبط، ومين هيتسفيد.')}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </label>

          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <button type="button" className="btn btn--ghost btn--block" onClick={() => fileRef.current?.click()}>
            <Icon name="camera" size={17} /> {photo ? t('تغيير الصورة') : t('ضيف صورة (اختياري)')}
          </button>
          {photo && <img className="sug-preview" src={photo} alt="" />}

          {error && <p className="alert alert--error">{error}</p>}

          <button
            type="button"
            className="btn btn--primary btn--block"
            disabled={busy || title.trim().length < 6 || place.trim().length < 3 || description.trim().length < 20}
            onClick={submit}
          >
            {busy ? t('بيتسجل…') : t('انشر الاقتراح')}
          </button>
        </div>
      </div>
    </div>
  )
}
