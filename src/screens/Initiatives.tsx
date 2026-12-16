// مبادرة النظافة: صور قبل وبعد + فيديو + تفاصيل، والمبادرة بتتراجع قبل ما النقاط تتصرف.
// وجنبها جدول النقاط الثابت اللي بيشرح الفرق بين البلاغ العادي والطارئ والمبادرة.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type Initiative, type PointsRule } from '../api'
import { formatNum, timeAgo } from '../store'
import { fileToDataUrl } from '../image'
import { t } from '../i18n'

const STATUS: Record<string, { label: string; cls: string }> = {
  review: { label: t('تحت المراجعة'), cls: 'chip--processing' },
  approved: { label: t('معتمدة'), cls: 'chip--resolved' },
  rejected: { label: t('مرفوضة'), cls: 'chip--rejected' },
}

function sizeMB(bytes: number | null) {
  if (!bytes) return ''
  return t('{0} ميجا', { 0: (bytes / 1024 / 1024).toFixed(1) })
}

export function InitiativesScreen() {
  const navigate = useNavigate()
  const [items, setItems] = useState<Initiative[]>([])
  const [rules, setRules] = useState<PointsRule[]>([])
  const [canReview, setCanReview] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState('')

  const load = () => api.initiatives()
    .then((r) => { setItems(r.items); setRules(r.rules); setCanReview(r.canReview); setNote(r.note) })
    .catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  async function review(item: Initiative, action: 'approve' | 'reject') {
    try {
      await api.reviewInitiative(item.id, action)
      setToast(action === 'approve' ? t('المبادرة اتعمدت والنقاط اتصرفت.') : t('المبادرة اترفضت.'))
      setTimeout(() => setToast(''), 2400)
      load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const queue = items.filter((i) => i.status === 'review')
  // الموظف شايف طابور المراجعة فوق، فمش بنكرره في القايمة
  const listed = canReview ? items.filter((i) => i.status !== 'review') : items

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('مبادرة النظافة')} subtitle={t('قبل وبعد، والنقاط بعد المراجعة')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {toast && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {toast}</p>}

        <button type="button" className="btn btn--primary btn--block" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} />{t('سجّل مبادرة')}</button>

        {/* جدول النقاط الثابت */}
        <section className="section">
          <div className="section__head"><h2>{t('جدول النقاط')}</h2><span className="section__hint">{t('ثابت ومعلن')}</span></div>
          <div className="points-table">
            {rules.map((r) => (
              <div className="points-row" key={r.id}>
                <span className="points-row__points">{formatNum(r.points)}</span>
                <span className="points-row__text">
                  <strong>{r.title}</strong>
                  <small>{r.note}</small>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* طابور المراجعة للموظف */}
        {canReview && queue.length > 0 && (
          <section className="section">
            <div className="section__head"><h2>{t('مبادرات مستنية مراجعة')}</h2><span className="count-pill">{queue.length}</span></div>
            <div className="list">
              {queue.map((i) => (
                <div className="init-card" key={i.id}>
                  <div className="init-card__head">
                    <span className="init-card__title">{i.title}</span>
                    <span className={'chip ' + STATUS[i.status].cls}>{STATUS[i.status].label}</span>
                  </div>
                  <p className="sug-card__meta"><Icon name="pin" size={12} /> {i.place} · {i.authorName}</p>
                  <div className="sheet-actions">
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => review(i, 'approve')}>
                      <Icon name="check" size={15} />{t('اعتماد وصرف النقاط')}</button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => review(i, 'reject')}>{t('رفض')}</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="section">
          <div className="section__head"><h2>{t('مبادرات الناس')}</h2><span className="count-pill">{listed.length}</span></div>
          <div className="list">
            {listed.map((i) => (
              <article className="init-card" key={i.id}>
                <div className="init-card__head">
                  <span className="init-card__title">{i.title}</span>
                  <span className={'chip ' + (STATUS[i.status]?.cls ?? 'chip--soon')}>{STATUS[i.status]?.label ?? i.status}</span>
                </div>
                <p className="sug-card__meta">
                  <Icon name="pin" size={12} /> {i.place} · {i.authorName} · {timeAgo(i.createdAt)}
                </p>
                <div className="init-photos">
                  <figure className="init-photo">
                    {i.beforePhoto ? <img src={i.beforePhoto} alt="" /> : (
                      <span className="init-photo__empty"><Icon name="camera" size={16} /> {t('مفيش صورة')}</span>
                    )}
                    <figcaption>{t('قبل')}</figcaption>
                  </figure>
                  <figure className="init-photo">
                    {i.afterPhoto ? <img src={i.afterPhoto} alt="" /> : (
                      <span className="init-photo__empty"><Icon name="camera" size={16} /> {t('مفيش صورة')}</span>
                    )}
                    <figcaption>{t('بعد')}</figcaption>
                  </figure>
                </div>
                <p className="sug-card__body">{i.description}</p>
                {i.demoPhotos && <p className="init-demo">{t('صور توضيحية للمبادرة (نسخة تجريبية).')}</p>}
                {i.videoName && (
                  <p className="init-video"><Icon name="image" size={13} /> {i.videoName} {sizeMB(i.videoSize)}</p>
                )}
                {i.status === 'approved' && (
                  <p className="init-points"><Icon name="star" size={13} /> اتصرف {formatNum(i.points)} نقطة</p>
                )}
              </article>
            ))}
            {items.length === 0 && !error && <p className="empty">{t('مفيش مبادرات لسه.')}</p>}
          </div>
          <p className="footnote">{note}</p>
        </section>
      </main>

      {adding && (
        <AddInitiative
          onClose={() => setAdding(false)}
          onDone={() => { setAdding(false); setToast('مبادرتك اتسجلت ومستنية المراجعة.'); setTimeout(() => setToast(''), 2600); load() }}
        />
      )}

      <BottomNav />
    </div>
  )
}

function AddInitiative({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [title, setTitle] = useState('')
  const [place, setPlace] = useState('')
  const [description, setDescription] = useState('')
  const [beforePhoto, setBeforePhoto] = useState<string | null>(null)
  const [afterPhoto, setAfterPhoto] = useState<string | null>(null)
  const [video, setVideo] = useState<{ name: string; size: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const beforeRef = useRef<HTMLInputElement | null>(null)
  const afterRef = useRef<HTMLInputElement | null>(null)
  const videoRef = useRef<HTMLInputElement | null>(null)

  async function pickPhoto(file: File | undefined, setter: (v: string) => void) {
    if (!file) return
    try {
      setter(await fileToDataUrl(file, 800))
    } catch {
      setError(t('مش قادر أقرأ الصورة، جرّب صورة تانية.'))
    }
  }

  async function submit() {
    setBusy(true)
    setError('')
    try {
      await api.createInitiative({
        title, place, description, beforePhoto, afterPhoto,
        videoName: video?.name ?? null, videoSize: video?.size ?? null,
      })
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
          <h3>{t('مبادرة نظافة')}</h3>
          <button type="button" className="icon-btn icon-btn--light" onClick={onClose} aria-label={t('إغلاق')}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="sheet__body">
          <label className="field">
            <span className="field__label">{t('عنوان المبادرة')}</span>
            <div className="field__box">
              <input value={title} maxLength={70} placeholder={t('مثال: تنظيف ساحة المسجد')} onChange={(e) => setTitle(e.target.value)} />
            </div>
          </label>

          <label className="field">
            <span className="field__label">{t('المكان')}</span>
            <div className="field__box">
              <Icon name="pin" size={17} className="field__icon" />
              <input value={place} maxLength={60} placeholder={t('الشارع أو المنطقة')} onChange={(e) => setPlace(e.target.value)} />
            </div>
          </label>

          <div className="init-upload">
            <input ref={beforeRef} type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0], setBeforePhoto)} />
            <input ref={afterRef} type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0], setAfterPhoto)} />
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => beforeRef.current?.click()}>
              <Icon name="camera" size={16} />{t('صورة قبل')}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => afterRef.current?.click()}>
              <Icon name="camera" size={16} />{t('صورة بعد')}</button>
          </div>
          {(beforePhoto || afterPhoto) && (
            <div className="init-photos">
              <figure className="init-photo">
                {beforePhoto ? <img src={beforePhoto} alt="" /> : <span className="init-photo__empty">{t('قبل')}</span>}
                <figcaption>{t('قبل')}</figcaption>
              </figure>
              <figure className="init-photo">
                {afterPhoto ? <img src={afterPhoto} alt="" /> : <span className="init-photo__empty">{t('بعد')}</span>}
                <figcaption>{t('بعد')}</figcaption>
              </figure>
            </div>
          )}

          <input
            ref={videoRef}
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) setVideo({ name: f.name, size: f.size })
            }}
          />
          <button type="button" className="btn btn--ghost btn--block" onClick={() => videoRef.current?.click()}>
            <Icon name="image" size={17} /> {video ? t('فيديو: {0}', { 0: video.name }) : t('ضيف فيديو للشغل')}
          </button>

          <label className="field">
            <span className="field__label">{t('تفاصيل الشغل')}</span>
            <div className="field__box field__box--area">
              <textarea
                value={description}
                maxLength={500}
                rows={4}
                placeholder={t('عملتوا إيه، مين شارك، وإيه النتيجة.')}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </label>

          <p className="sheet__note">{t('بعد ما الجهة تراجع الصور والفيديو، بتتصرف ١٠٠ نقطة على المحفظة.')}</p>

          {error && <p className="alert alert--error">{error}</p>}

          <button
            type="button"
            className="btn btn--primary btn--block"
            disabled={busy || title.trim().length < 6 || place.trim().length < 3 || description.trim().length < 20}
            onClick={submit}
          >
            {busy ? t('بيتسجل…') : t('ابعت للمراجعة')}
          </button>
        </div>
      </div>
    </div>
  )
}
