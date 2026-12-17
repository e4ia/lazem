// وضع السائح: خريطة مصر بأماكن مقيّمة، مكتبة معالم بصور حقيقية وتاريخ بلغتك،
// أفضل إقامة، ومنطقة تناسب ثقافة بلدك مع سفارتك ومدة الطيران.
// ملاحظة مهمة: التعرف على الصور هنا «مكتبة معالم مختارة»، مش تحليل صورة آلي.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { MapView } from '../components/MapView'
import { ScreenHeader } from '../components/ScreenHeader'
import { pick, t, useI18n } from '../i18n'
import { api, type TouristData } from '../api'
import { fileToDataUrl } from '../image'
import { formatNum, useApp } from '../store'

export function TouristScreen() {
  const navigate = useNavigate()
  // لغة الواجهة هي نفسها لغة التطبيق كلها — مش حاجة خاصة بمود السائح
  const { lang } = useI18n()
  const { setLanguage } = useApp()
  const [country, setCountry] = useState('DE')
  const [kind, setKind] = useState<'restaurant' | 'hotel'>('restaurant')
  const [data, setData] = useState<TouristData | null>(null)
  const [nights, setNights] = useState(5)
  const [error, setError] = useState('')
  const [identifying, setIdentifying] = useState(false)

  useEffect(() => {
    api.tourist(country).then(setData).catch((e: Error) => setError(e.message))
  }, [country])

  // الأماكن مرتبة بتقييم المواطنين، وبعدها عدد التقييمات
  const ranked = (data?.places ?? [])
    .filter((p) => p.kind === kind)
    .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)

  const hotels = (data?.places ?? [])
    .filter((p) => p.kind === 'hotel')
    .sort((a, b) => b.rating - a.rating || a.price - b.price)

  const mapMarkers = ranked.slice(0, 5).map((p) => ({
    id: p.id,
    lat: p.lat,
    lng: p.lng,
    title: pick(p.name, lang),
    sub: t('{0} · {1} · {2} {3}', { 0: pick(p.city, lang), 1: p.rating.toFixed(1), 2: formatNum(p.price), 3: t('جنيه') }),
    glyph: p.kind === 'hotel' ? 'building' : 'bread',
  }))

  const plan = (data?.stayPlans ?? []).find((p) => p.nights === nights) ?? data?.stayPlans?.[0]

  return (
    <div className="screen">
      <ScreenHeader title={t('دليل السياحة')} subtitle={t('معالم مصر ومطاعمها وفنادقها، بلغتك')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}

        {/* اللغة — صف لوحده بعنوانه، والشرائح بتلف مش بتتقص */}
        <section className="tour-bar">
          <div className="tour-bar__row">
            <span className="tour-bar__label">{t('اللغة')}</span>
            <div className="chips-row">
              {(data?.languages ?? []).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  disabled={!l.ready}
                  className={'chip chip--filter' + (lang === l.id ? ' is-active' : '') + (l.ready ? '' : ' is-off')}
                  onClick={() => { if (l.ready) setLanguage(l.id as 'ar' | 'en' | 'fr') }}
                  title={l.ready ? l.label : t('{0} — {1}', { 0: l.label, 1: t('قريبًا') })}
                >
                  {l.label}{!l.ready && t(' · {0}', { 0: t('قريبًا') })}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* اكتشف: مطاعم وفنادق مرتبة */}
        <section className="section">
          <div className="section__head">
            <h2>{t('اكتشف')}</h2>
            <span className="section__hint">{t('مرتّب بتقييم المواطنين')}</span>
          </div>

          <div className="seg seg--block">
            <button type="button" className={'seg__item' + (kind === 'restaurant' ? ' is-active' : '')} onClick={() => setKind('restaurant')}>
              {t('مطاعم')}
            </button>
            <button type="button" className={'seg__item' + (kind === 'hotel' ? ' is-active' : '')} onClick={() => setKind('hotel')}>
              {t('فنادق')}
            </button>
          </div>

          {mapMarkers.length > 0 && (
            <MapView
              center={{ lat: mapMarkers[0].lat, lng: mapMarkers[0].lng }}
              zoom={12}
              height={200}
              fitToMarkers
              caption={t('أماكن مقيّمة على الخريطة')}
              markers={mapMarkers}
            />
          )}

          <div className="list">
            {ranked.map((p, i) => (
              <div className="rank-card" key={p.id}>
                <span className="rank-card__num">{i + 1}</span>
                <span className="rank-card__text">
                  <span className="rank-card__title">{pick(p.name, lang)}</span>
                  <span className="rank-card__meta">
                    {pick(p.city, lang)} · {pick(p.tag, lang)}
                  </span>
                  <span className="rank-card__rate">
                    <Icon name="star" size={12} /> {p.rating.toFixed(1)}
                    <small>({formatNum(p.reviews)})</small>
                    <span className="rank-card__price">
                      {formatNum(p.price)} {t('جنيه')} · {kind === 'hotel' ? t('الليلة') : t('للفرد')}
                    </span>
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* صوّر مكان */}
        <section className="section">
          <div className="section__head"><h2>{t('صوّر مكان')}</h2></div>
          <p className="tour-note">
            <Icon name="info" size={14} /> {t('مش بنعرّف الصور تلقائيًا: دي مكتبة معالم مختارة ومتأكدين منها. ارفع صورتك للمقارنة، أو اختار المعلم من المكتبة واقرأ تاريخه بلغتك.')}
          </p>

          <label className="btn btn--ghost btn--block">
            <Icon name="camera" size={17} /> {identifying ? '…' : t('ارفع صورة')}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setIdentifying(true)
                setError('')
                try {
                  // الصورة بتتصغّر هنا وبتروح للسيرفر، والسيرفر هو اللي بيكلم خدمة الذكاء الاصطناعي
                  const dataUrl = await fileToDataUrl(file, 700)
                  const res = await api.identify(dataUrl)
                  if (res.matched && res.landmarkId) {
                    navigate(`/tourist/landmark/${res.landmarkId}?by=ai`)
                  } else {
                    navigate(`/tourist/photo?name=${encodeURIComponent(file.name)}&why=${res.source}`)
                  }
                } catch {
                  navigate(`/tourist/photo?name=${encodeURIComponent(file.name)}&why=ai-error`)
                } finally {
                  setIdentifying(false)
                }
              }}
            />
          </label>

          <div className="lm-grid">
            {(data?.landmarks ?? []).map((lm) => (
              <button key={lm.id} type="button" className="lm-card" onClick={() => navigate(`/tourist/landmark/${lm.id}`)}>
                <img src={lm.photo} alt={pick(lm.name, lang)} loading="lazy" />
                <span className="lm-card__name">{pick(lm.name, lang)}</span>
                <span className="lm-card__city">{pick(lm.city, lang)}</span>
              </button>
            ))}
          </div>
        </section>

        {/* أفضل إقامة + خطة */}
        <section className="section">
          <div className="section__head">
            <h2>{t('أفضل إقامة')}</h2>
            <span className="section__hint">{t('فنادق مرتّبة بتقييم المواطنين والسعر.')}</span>
          </div>

          <div className="chips-row">
            {(data?.stayPlans ?? []).map((p) => (
              <button
                key={p.nights}
                type="button"
                className={'chip chip--filter' + (nights === p.nights ? ' is-active' : '')}
                onClick={() => setNights(p.nights)}
              >
                {formatNum(p.nights)} {t('ليالٍ')}
              </button>
            ))}
          </div>

          {plan && (
            <div className="plan-card">
              <strong>{pick(plan.title, lang)}</strong>
              <p>{pick(plan.plan, lang)}</p>
            </div>
          )}

          <div className="list">
            {hotels.slice(0, 4).map((h, i) => (
              <div className="rank-card" key={h.id}>
                <span className="rank-card__num">{i + 1}</span>
                <span className="rank-card__text">
                  <span className="rank-card__title">{pick(h.name, lang)}</span>
                  <span className="rank-card__meta">{pick(h.city, lang)} · {pick(h.tag, lang)}</span>
                  <span className="rank-card__rate">
                    <Icon name="star" size={12} /> {h.rating.toFixed(1)}
                    <small>({formatNum(h.reviews)})</small>
                    <span className="rank-card__price">{formatNum(h.price)} {t('جنيه')} · {t('الليلة')}</span>
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* بلدك: الثقافة + السفارة + الطيران */}
        {data && (
          <section className="section">
            <div className="section__head"><h2>{t('بلدك')}</h2></div>

            <div className="tour-bar__row">
              <span className="tour-bar__label">{t('اختار بلدك')}</span>
              <div className="chips-row">
                {(data.countries ?? []).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={'chip chip--pick' + (country === c.id ? ' is-active' : '')}
                    onClick={() => setCountry(c.id)}
                  >
                    {pick(c as unknown as Record<string, string>, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="plan-card">
              <strong>{t('منطقة تناسب ثقافتك')}: {pick(data.origin.area, lang)}</strong>
              <p>{pick(data.origin.note, lang)}</p>
            </div>

            <div className="kv">
              <div className="kv__row">
                <span>{t('سفارتك في القاهرة')}</span>
                <strong>{pick(data.embassy.name, lang)}</strong>
              </div>
              <div className="kv__row">
                <span>{t('مدة الطيران من بلدك')}</span>
                <strong>{pick(data.origin.city, lang)} → Cairo · {data.origin.hours} {t('ساعات')}</strong>
              </div>
            </div>

            <div className="sheet-actions">
              <a className="btn btn--primary" href={`tel:${data.embassy.phone}`}>
                <Icon name="phone" size={17} /> {t('اتصل')}
              </a>
              <a
                className="btn btn--ghost"
                href={`https://www.openstreetmap.org/?mlat=${data.embassy.lat}&mlon=${data.embassy.lng}#map=16/${data.embassy.lat}/${data.embassy.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="map" size={17} /> {t('افتح الخريطة')}
              </a>
            </div>
            <p className="tour-note">{pick(data.embassy.address, lang)} · {pick(data.embassy.hours, lang)}</p>
          </section>
        )}

        {!data && !error && <p className="empty">…</p>}
      </main>
    </div>
  )
}
