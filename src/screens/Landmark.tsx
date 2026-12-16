// صفحة المعلم: صورته الحقيقية وتاريخه بلغة السائح (فترة البناء، اللي بناه، ليه، وقبل كده كان إيه).

import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { MapView } from '../components/MapView'
import { ScreenHeader } from '../components/ScreenHeader'
import { pick, t, useI18n, LANGS } from '../i18n'
import { api, type Landmark } from '../api'
import { useApp } from '../store'

export function LandmarkScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const byAi = params.get('by') === 'ai'
  const { lang } = useI18n()
  const { setLanguage } = useApp()
  const [landmark, setLandmark] = useState<Landmark | null>(null)
  const [ready, setReady] = useState<{ id: string; label: string; ready: boolean }[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    api.tourist('DE')
      .then((d) => {
        setLandmark(d.landmarks.find((l) => l.id === id) ?? null)
        setReady(d.languages)
      })
      .catch((e: Error) => setError(e.message))
  }, [id])

  return (
    <div className="screen">
      <ScreenHeader title={t('معلم')} onBack={() => navigate('/tourist')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}

        <div className="chips-row chips-row--scroll">
          {LANGS.map((l) => {
            const supported = ready.length ? ready.find((r) => r.id === l.id)?.ready : true
            return (
              <button
                key={l.id}
                type="button"
                disabled={!supported}
                className={'chip chip--filter' + (lang === l.id ? ' is-active' : '') + (supported ? '' : ' is-off')}
                onClick={() => { if (supported) setLanguage(l.id) }}
              >
                {l.label}
              </button>
            )
          })}
        </div>

        {landmark ? (
          <>
            {byAi && <p className="alert alert--ok"><Icon name="sparkles" size={15} />{t('الصورة اتعرّف عليها بالذكاء الاصطناعي من مكتبة المعالم.')}</p>}

            <figure className="lm-hero">
              <img src={landmark.photo} alt={pick(landmark.name, lang)} />
              <figcaption>
                <strong>{pick(landmark.name, lang)}</strong>
                <span>{pick(landmark.city, lang)} · {pick(landmark.period, lang)}</span>
              </figcaption>
            </figure>

            <div className="kv">
              <div className="kv__row"><span>{t('الفترة')}</span><strong>{pick(landmark.period, lang)}</strong></div>
              <div className="kv__row"><span>{t('اللي بناه')}</span><strong>{pick(landmark.builder, lang)}</strong></div>
              <div className="kv__row"><span>{t('ليه اتبنى')}</span><strong>{pick(landmark.why, lang)}</strong></div>
            </div>

            <section className="lm-block">
              <h3><Icon name="clock" size={15} /> {t('قبل كده كان إيه')}</h3>
              <p>{pick(landmark.before, lang)}</p>
            </section>

            <section className="lm-block">
              <h3><Icon name="book" size={15} /> {t('الحكاية')}</h3>
              <p>{pick(landmark.history, lang)}</p>
            </section>

            <MapView
              center={{ lat: landmark.lat, lng: landmark.lng }}
              zoom={13}
              height={190}
              markers={[{ id: landmark.id, lat: landmark.lat, lng: landmark.lng, title: pick(landmark.name, lang), glyph: 'landmark' }]}
              caption={pick(landmark.city, lang)}
            />
          </>
        ) : (
          !error && <p className="empty">…</p>
        )}
      </main>
    </div>
  )
}
