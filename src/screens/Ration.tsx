// البطاقة التموينية: رصيد نقاط البطاقة، العيش البلدي المتبقي، وسجل المشتريات وأماكنها.
// وجنبه رصيد نقاط «لازم» مع توضيح الفرق والعلاقة بينهم.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type RationData } from '../api'
import { formatNum, timeAgo } from '../store'
import { t } from '../i18n'

export function RationScreen() {
  const navigate = useNavigate()
  const [data, setData] = useState<RationData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.ration().then(setData).catch((e: Error) => setError(e.message))
  }, [])

  const card = data?.card
  const pointsPct = card ? Math.round((card.points / card.pointsQuota) * 100) : 0
  const loavesPct = card ? Math.round((card.loavesLeft / card.loavesQuota) * 100) : 0

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('البطاقة التموينية')} subtitle={t('رصيدك والعيش وسجل مشترياتك')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}

        {card ? (
          <section className="ration-card">
            <header className="ration-card__head">
              <span className="ration-card__kicker">بطاقة التموين · {card.month}</span>
              <span className="ration-card__num" dir="ltr">{card.cardNumber}</span>
            </header>

            <div className="ration-card__stats">
              <div>
                <strong>{formatNum(card.points)}</strong>
                <span>{t('نقطة متبقية من {0}', { 0: formatNum(card.pointsQuota) })}</span>
              </div>
              <div>
                <strong>{formatNum(card.loavesLeft)}</strong>
                <span>{t('رغيف عيش متبقي من {0}', { 0: formatNum(card.loavesQuota) })}</span>
              </div>
            </div>

            <div className="ration-bar">
              <span style={{ width: pointsPct + '%' }} />
            </div>
            <div className="ration-bar ration-bar--loaves">
              <span style={{ width: loavesPct + '%' }} />
            </div>

            <p className="ration-card__foot">
              {t('{0} · أسرة {1} أفراد · آخر تحديث {2}', { 0: card.office, 1: formatNum(card.familySize), 2: timeAgo(card.updatedAt) })}
            </p>
          </section>
        ) : (
          !error && <p className="empty">{t('بنحمّل بيانات البطاقة…')}</p>
        )}

        {/* الفرق بين نقاط لازم ونقاط البطاقة */}
        {data && (
          <section className="section">
            <div className="section__head"><h2>{t('نقاط لازم ونقاط البطاقة')}</h2></div>
            <div className="card card--pad">
              <div className="kv">
                <div className="kv__row">
                  <span>{t('نقاط لازم (مكافأة البلاغات)')}</span>
                  <strong>{formatNum(data.walletPoints)} نقطة</strong>
                </div>
                <div className="kv__row">
                  <span>{t('رصيد البطاقة التموينية')}</span>
                  <strong>{card ? t('{0} نقطة', { 0: formatNum(card.points) }) : '—'}</strong>
                </div>
                <div className="kv__row">
                  <span>{t('سعر التحويل')}</span>
                  <strong>{t('{0} نقطة لازم = ١ نقطة بطاقة', { 0: formatNum(data.convertRate) })}</strong>
                </div>
              </div>
              <p className="sheet__note">{t('نقاط لازم بتجمعها من البلاغات، ولما تستبدلها بتتحول لرصيد على بطاقتك التموينية. الرصيد اللي فوق ده رصيد البطاقة نفسه اللي بتشتري بيه من التموين.')}</p>
              <button type="button" className="btn btn--ghost btn--block" onClick={() => navigate('/wallet')}>
                <Icon name="wallet" size={17} />{t('استبدال نقاط من المحفظة')}</button>
            </div>
          </section>
        )}

        <section className="section">
          <div className="section__head">
            <h2>{t('سجل المشتريات')}</h2>
            <span className="count-pill">{data?.purchases.length ?? 0}</span>
          </div>
          <div className="list">
            {(data?.purchases ?? []).map((p) => (
              <div className="row row--static" key={p.id}>
                <span className="row__icon"><Icon name="receipt" size={19} /></span>
                <span className="row__text">
                  <span className="row__title">{p.place}</span>
                  <span className="row__meta">
                    {p.item} · {timeAgo(p.at)}
                  </span>
                </span>
                <span className="ration-use">
                  {p.points > 0 && <span>{formatNum(p.points)} نقطة</span>}
                  {p.loaves > 0 && <span>{formatNum(p.loaves)} رغيف</span>}
                </span>
              </div>
            ))}
            {data?.purchases.length === 0 && <p className="empty">{t('مفيش مشتريات على البطاقة لسه.')}</p>}
          </div>
          <p className="footnote">السجل من واقع آخر {data?.purchases.length ?? 0} عمليات على البطاقة، ومكتوب فيها المكان اللي اشتريت منه.</p>
        </section>
      </main>

      <BottomNav />
    </div>
  )
}
