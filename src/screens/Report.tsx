// مسار البلاغ: اختيار القطاع ← صورة ← تفاصيل وموقع تلقائي ← إرسال.
// كل خطوة ليها حالة واضحة، وفي الآخر بنشوف رقم المتابعة وحالة البلاغ.

import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ScreenHeader } from '../components/ScreenHeader'
import { Icon } from '../components/Icon'
import { SectorMark } from '../components/SectorMark'
import { MapView } from '../components/MapView'
import { CaseHelper } from '../components/CaseHelper'
import { EmergencyButton } from '../components/Emergency'
import { LANDMARKS, SECTORS, SEVERITIES, STATUS_STEPS, SUBCATEGORIES, type SectorId } from '../data'
import { useApp } from '../store'
import { fileToDataUrl } from '../image'
import type { CaseAnswer, Report } from '../api'
import { t } from '../i18n'
import { getAgency, sectorLabel, type Agency, type AgencySector } from '../agencies'
import { useAgencyReporting } from './Agencies'

type LocationState = {
  status: 'loading' | 'ready'
  address: string
  lat: number | null
  lng: number | null
  accuracy: number | null
}

// الموقع التجريبي: في النسخة النهائية بيتنادى خدمة عكس الإحداثيات (Reverse Geocoding)
const DEMO_ADDRESS = 'شارع التحرير، الدقي، الجيزة'

const TITLE_SUGGESTIONS: Record<SectorId, string[]> = {
  local: [t('صندوق قمامة مكسور'), t('إنارة مطفية'), t('مياه راكدة'), t('إشغال طريق')],
  health: [t('نقص أدوية في مستشفى'), t('مستشفى بدون أطباء'), t('صيدلية مخالفة')],
  awqaf: [t('مسجد يحتاج صيانة'), t('دورة تحفيظ متوقفة')],
  culture: [t('إضاءة مقطوعة في قصر ثقافة'), t('مكتبة عامة مقفولة')],
  police: [t('مخالفة مرور'), t('إشغال رصيف'), t('تكدس أمني')],
  transport: [t('مطب صناعي'), t('محطة بدون إضاءة'), t('أتوبيس متأخر')],
  supply: [t('خبز ناقص في المخبز'), t('سعر مخالف في السوق'), t('بطاقة تموين متوقفة')],
  education: [t('مدرسة بدون مدرسين'), t('فصل مزدحم'), t('مياه في دورة المدرسة')],
}

// المسافة بين نقطتين بالكيلومتر (معادلة هافرساين) — بنستخدمها لأقرب علامة
function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLng = ((bLng - aLng) * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

function formatDistance(km: number) {
  if (km < 0.05) return t('على بعد خطوات')
  return km < 1 ? t('{0} متر', { 0: Math.round(km * 1000) }) : t('{0} كم', { 0: km.toFixed(1) })
}

export function ReportScreen() {
  const [params] = useSearchParams()
  const agencyId = params.get('agency')
  const sectorParam = params.get('sector')
  const initialSector = SECTORS.find((item) => item.id === sectorParam)?.id ?? null
  if (agencyId !== null) return <AgencyReport key={agencyId} id={agencyId} />
  return <ReportForm key={initialSector ?? 'sector'} initialSector={initialSector} />
}

function AgencyReport({ id }: { id: string }) {
  const navigate = useNavigate()
  const agency = getAgency(id)
  const reporting = useAgencyReporting()
  if (agency && reporting) return <ReportForm agency={agency} initialSector={agency.sector} />
  return <div className="screen">
    <ScreenHeader title={t('بلاغ جديد')} onBack={() => navigate(agency ? `/agencies/${id}` : '/agencies')} />
    <main className="screen__body"><p role="status">{t(!agency ? 'الجهة مش موجودة في الدليل.' : reporting === null ? 'جاري التحميل' : 'البلاغات للجهات متاحة في النسخة التجريبية فقط.')}</p></main>
  </div>
}

function ReportForm({ agency, initialSector }: { agency?: Agency; initialSector: AgencySector | null }) {
  const navigate = useNavigate()
  const { submitReport } = useApp()
  const firstStep = agency ? 2 : 1
  const [step, setStep] = useState(firstStep)
  const [sector, setSector] = useState(initialSector)
  const [category, setCategory] = useState<string | null>(null)
  const [severity, setSeverity] = useState<'low' | 'mid' | 'high'>('mid')
  const [helperAnswers, setHelperAnswers] = useState<CaseAnswer[] | undefined>()
  const [photo, setPhoto] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<Report | null>(null)
  const [location, setLocation] = useState<LocationState>({
    status: 'loading', address: '', lat: null, lng: null, accuracy: null,
  })

  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  // تحديد الموقع: بنحاول نجيب موقع الجهاز، ولو مش متاح بنستخدم موقع تجريبي
  function detectLocation() {
    setLocation({ status: 'loading', address: '', lat: null, lng: null, accuracy: null })
    const fallback = () =>
      setLocation({ status: 'ready', address: DEMO_ADDRESS, lat: 30.0384, lng: 31.2115, accuracy: 12 })

    if (!navigator.geolocation) return setTimeout(fallback, 600)

    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({
        status: 'ready',
        address: DEMO_ADDRESS,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: Math.round(pos.coords.accuracy),
      }),
      fallback,
      { timeout: 2500, maximumAge: 60000 },
    )
  }

  useEffect(() => {
    if (step === 4 && location.status === 'loading' && !location.address) detectLocation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  async function pickPhoto(file: File | undefined) {
    if (!file) return
    setError('')
    try {
      const dataUrl = await fileToDataUrl(file)
      setPhoto(dataUrl)
      // بنحتفظ بالصورة مؤقتًا على الجهاز لحد ما البلاغ يتبعت (تظهر في «مساحة التخزين»)
      try { localStorage.setItem('lazem.cache.photo', dataUrl) } catch { /* التخزين ممتلئ */ }
    } catch {
      setError(t('مش قادر أقرأ الصورة، جرّب صورة تانية.'))
    }
  }

  async function send() {
    if (!sector) return
    if (title.trim().length < 5) return setError(t('اكتب عنوان واضح للبلاغ.'))
    if (location.status !== 'ready') return setError(t('استنى ثانية لحد ما نحدد موقعك.'))
    if (!category) return setError(t('اختار نوع المشكلة الأول.'))

    setBusy(true)
    setError('')
    try {
      const report = await submitReport({
        sector,
        ...(agency ? { agencyId: agency.id } : {}),
        category: category ?? '',
        severity,
        title: title.trim(),
        description: description.trim(),
        address: location.address,
        lat: location.lat,
        lng: location.lng,
        photo,
        helperAnswers,
      })
      try { localStorage.removeItem('lazem.cache.photo') } catch { /* مش مشكلة */ }
      setCreated(report)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('حصل خطأ في إرسال البلاغ'))
    } finally {
      setBusy(false)
    }
  }

  // أقرب نقطة دالة لموقع البلاغ
  const nearest = (() => {
    if (location.lat === null || location.lng === null) return null
    const sorted = LANDMARKS
      .map((l) => ({ ...l, km: distanceKm(location.lat!, location.lng!, l.lat, l.lng) }))
      .sort((a, b) => a.km - b.km)
    return sorted[0] ?? null
  })()

  const sectorName = sector ? sectorLabel(sector) : ''
  const subcategories = agency ? [
    ...[...new Map(agency.numbers.map((line) => [line.service_id, line.service_ar])).entries()]
      .map(([id, name]) => ({ id, name, icon: 'file' })),
    { id: 'other', name: 'مشكلة تانية تخص الجهة', icon: 'file' },
  ] : sector && sector !== 'agency' ? SUBCATEGORIES[sector] : []

  // ---------- شاشة النجاح ----------
  if (created) {
    const receivingAgency = getAgency(created.agencyId)
    const receivingSector = receivingAgency ? sectorLabel(receivingAgency.sector) : SECTORS.find((s) => s.id === created.sector)?.name ?? ''
    return (
      <div className="screen">
        <ScreenHeader title={t('تم إرسال البلاغ')} onBack={() => navigate('/home')} />
        <div className="screen__body">
          <div className="success">
            <span className="success__badge"><Icon name="check" size={38} strokeWidth={3} /></span>
            <h2>{t('بلاغك وصل للجهة المسؤولة')}</h2>
            <p>{t('البلاغ ظاهر في طابور {0} داخل النسخة التجريبية. مفيش إرسال فعلي لجهة حكومية.', { 0: receivingAgency?.name ?? receivingSector })}</p>

            {created.caseHelper?.verdict === 'official' && <p className="prototype-notice">مساعد الحالة أعفاك من التعامل بنفسك. المكافأة عند الحل ثلاثة أرباع النقاط.</p>}
            <div className="ticket">
              <div className="ticket__row">
                <span>{t('رقم المتابعة')}</span>
                <strong>{created.code}</strong>
              </div>
              {receivingAgency && <div className="ticket__row"><span>{t('الجهة')}</span><strong>{receivingAgency.name}</strong></div>}
              <div className="ticket__row">
                <span>{t('القطاع')}</span>
                <strong>{t(receivingSector)}</strong>
              </div>
              <div className="ticket__row">
                <span>{t('المكان')}</span>
                <strong>{created.address}</strong>
              </div>
              <div className="ticket__row ticket__row--gold">
                <span>{t('النقاط')}</span>
                <strong>+{created.points} نقطة عند الحل</strong>
              </div>
            </div>

            <div className="timeline">
              {STATUS_STEPS.map((label, i) => (
                <div key={label} className={'timeline__step' + (i === 0 ? ' is-done' : '')}>
                  <span className="timeline__dot">{i === 0 ? <Icon name="check" size={12} /> : i + 1}</span>
                  <span>{label}{i === 0 && receivingAgency && <small className="agency-timeline-name">{receivingAgency.name}</small>}</span>
                </div>
              ))}
            </div>

            <div className="success__actions">
              <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/reports')}>{t('متابعة البلاغ')}</button>
              <button
                type="button"
                className="btn btn--ghost btn--block"
                onClick={() => {
                  setCreated(null); setStep(firstStep); setSector(agency?.sector ?? null); setCategory(null); setSeverity('mid')
                  setPhoto(null); setHelperAnswers(undefined); setTitle(''); setDescription('')
                  setLocation({ status: 'loading', address: '', lat: null, lng: null, accuracy: null })
                }}
              >{t('بلاغ جديد')}</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <ScreenHeader
        title={t('بلاغ جديد')}
        subtitle={t('خطوة {0} من {1}', { 0: step - firstStep + 1, 1: 5 - firstStep })}
        action={<EmergencyButton />}
        onBack={() => { if (step === firstStep) { if (agency) navigate(`/agencies/${agency.id}`); else navigate(-1) } else { if (step === 4) setHelperAnswers(undefined); setStep(step - 1) } }}
      />

      <div className="steps">
        {[t('القطاع'), t('التصنيف'), t('الصورة'), t('التفاصيل')].slice(firstStep - 1).map((label, i) => (
          <div key={label} className={'steps__item' + (step > i + firstStep ? ' is-done' : '') + (step === i + firstStep ? ' is-active' : '')}>
            <span className="steps__bar" />
            <span className="steps__label">{label}</span>
          </div>
        ))}
      </div>

      <div className="screen__body">
        {error && <p className="form-error">{error}</p>}
        {agency && <div className="agency-prefill"><span className="agency-prefill__icon"><Icon name="landmark" size={22} /></span><div><span>{t('الجهة المستلمة')}</span><strong>{agency.name}</strong><small>{t('القطاع داخل التطبيق')}: {t(sectorName)}</small></div><Icon name="lock" size={17} /></div>}

        {/* خطوة 1: اختيار القطاع */}
        {step === 1 && (
          <>
            <h2 className="step-title">{t('البلاغ على قطاع إيه؟')}</h2>
            <div className="pick-list">
              {SECTORS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={'pick' + (sector === s.id ? ' is-selected' : '')}
                  onClick={() => setSector(s.id)}
                >
                  <SectorMark sector={s} size={42} />
                  <span className="pick__text">
                    <span className="pick__title">{t(s.name)}</span>
                    <span className="pick__desc">{t(s.desc)}</span>
                  </span>
                  <span className="pick__radio">{sector === s.id && <Icon name="check" size={13} />}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn--primary btn--block"
              disabled={!sector}
              onClick={() => { setCategory(null); setHelperAnswers(undefined); setStep(2) }}
            >{t('التالي')}</button>
          </>
        )}

        {/* خطوة 2: التصنيف الفرعي ودرجة الخطر */}
        {step === 2 && (
          <>
            <h2 className="step-title">{t('المشكلة إيه بالتحديد؟')}</h2>
            <p className="step-sub">{agency ? t('اختار الأقرب لمشكلتك.') : t('{0}، اختار الأقرب لمشكلتك.', { 0: t(sectorName) })}</p>

            <div className="subcat-grid">
              {subcategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={'subcat' + (category === c.id ? ' is-selected' : '')}
                  onClick={() => setCategory(c.id)}
                >
                  <span className="subcat__icon"><Icon name={c.icon} size={19} /></span>
                  <span className="subcat__name">{t(c.name)}</span>
                  {category === c.id && <span className="subcat__check"><Icon name="check" size={11} /></span>}
                </button>
              ))}
            </div>

            <h3 className="step-sub-title">{t('الشدة قد إيه؟')}</h3>
            <div className="sev-row">
              {SEVERITIES.map((sv) => (
                <button
                  key={sv.id}
                  type="button"
                  className={'sev' + (severity === sv.id ? ' is-selected' : '')}
                  style={{ '--sev': sv.color } as React.CSSProperties}
                  onClick={() => setSeverity(sv.id)}
                >
                  <span className="sev__dot" />
                  <strong>{t(sv.name)}</strong>
                  <small>{t(sv.desc)}</small>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn--primary btn--block"
              disabled={!category}
              onClick={() => setStep(3)}
            >{t('التالي')}</button>
          </>
        )}

        {/* خطوة 3: الصورة */}
        {step === 3 && (
          <>
            <h2 className="step-title">{t('صوّر المشكلة')}</h2>
            <p className="step-sub">{t('الصورة بتخلي الجهة تعرف تتصرف أسرع.')}</p>

            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => pickPhoto(e.target.files?.[0])}
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => pickPhoto(e.target.files?.[0])}
            />

            {photo ? (
              <div className="photo-preview">
                <img src={photo} alt={t('صورة البلاغ')} />
                <button type="button" className="photo-preview__remove" onClick={() => setPhoto(null)} aria-label={t('حذف الصورة')}>
                  <Icon name="close" size={18} />
                </button>
                <span className="photo-preview__ok"><Icon name="check" size={14} /> {t('الصورة اتضافت')}</span>
              </div>
            ) : (
              <div className="photo-drop">
                <span className="photo-drop__icon"><Icon name="camera" size={30} /></span>
                <p>{t('افتح الكاميرا وصوّر المكان')}</p>
                <span className="photo-drop__hint">{t('تقدر كمان تختار صورة من المعرض')}</span>
              </div>
            )}

            <div className="row-2">
              <button type="button" className="btn btn--primary" onClick={() => cameraRef.current?.click()}>
                <Icon name="camera" size={18} />{t('الكاميرا')}</button>
              <button type="button" className="btn btn--ghost" onClick={() => galleryRef.current?.click()}>
                <Icon name="image" size={18} />{t('المعرض')}</button>
            </div>

            <button type="button" className="btn btn--soft btn--block" onClick={() => setStep(4)}>
              {photo ? t('التالي') : t('أكمل من غير صورة')}
            </button>
          </>
        )}

        {/* خطوة 4: التفاصيل والموقع */}
        {step === 4 && (
          <>
            <h2 className="step-title">{t('تفاصيل البلاغ')}</h2>
            {sector && <CaseHelper key={sector} sector={agency ? 'agency' : sector} severity={severity} onResult={setHelperAnswers} />}

            {/* خطوة الموقع: خريطة كبيرة + دبوس + بيانات الموقع + أقرب علامة */}
            <section className="loc-step">
              {location.status === 'ready' && location.lat !== null && location.lng !== null ? (
                <MapView
                  center={{ lat: location.lat, lng: location.lng }}
                  zoom={15}
                  height={236}
                  draggablePin
                  caption={t('اسحب الدبوس على المكان بالظبط')}
                  onPick={(lat, lng) =>
                    setLocation((l) => ({ ...l, lat, lng, address: t('موقع عدّلته بنفسك على الخريطة') }))
                  }
                />
              ) : (
                <div className="loc-step__loading">
                  <Icon name="loader" size={22} className="spin" />
                  <span>{t('بنحدد موقعك على الخريطة…')}</span>
                </div>
              )}

              <div className="loc-step__card">
                <div className="loc-step__row">
                  <span className="loc-step__k">{t('العنوان')}</span>
                  <strong className="loc-step__address">
                    {location.status === 'ready' ? location.address : t('بنحدد…')}
                  </strong>
                </div>

                <div className="loc-step__row">
                  <span className="loc-step__k">{t('دقة الموقع')}</span>
                  <span className="loc-acc">
                    <span className="loc-acc__dot" />
                    {location.accuracy && location.accuracy > 0 ? t('{0} متر', { 0: location.accuracy }) : t('عالية')}
                    {location.lat !== null && location.lng !== null && (
                      <span className="loc-acc__coords" dir="ltr">
                        {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                      </span>
                    )}
                  </span>
                </div>

                <div className="loc-step__row">
                  <span className="loc-step__k">{t('أقرب علامة')}</span>
                  <span className="loc-step__near">
                    <Icon name="pin" size={14} />
                    {nearest ? `${nearest.name} · ${formatDistance(nearest.km)}` : '—'}
                  </span>
                </div>

                <div className="loc-step__actions">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={detectLocation}>
                    <Icon name="locate" size={16} />{t('حدد موقعي تاني')}</button>
                  <span className="loc-step__hint">{t('أو اسحب الدبوس على المكان')}</span>
                </div>
              </div>
            </section>

            <label className="field">
              <span className="field__label">{t('عنوان البلاغ')}</span>
              <div className="field__box">
                <input
                  placeholder={t(agency ? 'اكتب عنوان واضح للمشكلة' : 'مثال: صندوق قمامة مكسور')}
                  value={title}
                  maxLength={70}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </label>

            {!agency && sector !== 'agency' && <div className="chips-row">
              {TITLE_SUGGESTIONS[sector ?? 'local'].map((s) => (
                <button key={s} type="button" className="chip chip--pick" onClick={() => setTitle(s)}>
                  <Icon name="sparkles" size={12} /> {s}
                </button>
              ))}
            </div>}

            <label className="field">
              <span className="field__label">{t('تفاصيل إضافية')}</span>
              <div className="field__box field__box--area">
                <textarea
                  placeholder={t('اكتب اللي شوفته: إيه المشكلة، من امتى، وأي تفاصيل تساعد الجهة.')}
                  rows={4}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </label>

            <button
              type="button"
              className="btn btn--primary btn--block"
              disabled={busy || title.trim().length < 5}
              onClick={send}
            >
              {busy ? <Icon name="loader" size={20} className="spin" /> : <><Icon name="send" size={18} /> {t('إرسال البلاغ')}</>}
            </button>
            <p className="footnote">{t('بعد الإرسال بتاخد رقم متابعة، وتقدر تتابع حالة البلاغ من «بلاغاتي».')}</p>
          </>
        )}
      </div>
    </div>
  )
}
