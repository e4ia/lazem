// محفظة النقاط: الرصيد، إزاي بتكسب نقاط، واستبدالها كاش أو تموين أو إنترنت.

import { useState } from 'react'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { EARN_RULES, REDEEM_OPTIONS } from '../data'
import economy from '../shared/economy.json'
import { useNavigate } from 'react-router-dom'
import { formatNum, timeAgo, useApp } from '../store'
import { t } from '../i18n'

export function WalletScreen() {
  const navigate = useNavigate()
  const { points, transactions, redeem, user } = useApp()
  const [selected, setSelected] = useState<typeof REDEEM_OPTIONS[number] | null>(null)
  const [amount, setAmount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const cashRate = REDEEM_OPTIONS.find((option) => option.id === 'cash')!.rate
  const cashValue = Math.floor(points / cashRate)
  const milestone = economy.goldMilestone
  const progress = points % milestone

  function openRedeem(option: typeof REDEEM_OPTIONS[number]) {
    setSelected(option)
    setError('')
    setAmount(Math.min(points - (points % option.rate), option.min + (option.rate * 4)))
  }

  async function confirm() {
    if (!selected) return
    setBusy(true)
    setError('')
    try {
      const message = await redeem(selected.id, amount)
      setToast(message)
      setSelected(null)
      setTimeout(() => setToast(''), 4000)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('حصل خطأ في الاستبدال'))
    } finally {
      setBusy(false)
    }
  }

  const units = selected ? amount / selected.rate : 0

  return (
    <div className="screen screen--with-nav">
      <header className="page-header">
        <h1>{t('محفظة النقاط')}</h1>
        <p>{t('نقاطك بتتحول لفلوس وخدمات')}</p>
      </header>

      <main className="screen__body">
        {toast && (
          <div className="toast"><Icon name="check" size={16} /> {toast}</div>
        )}

        {/* الاستبدال محتاج رقم متأكد — بنقولها قبل ما يجرّب ويترفض */}
        {user && !user.verified && (
          <button type="button" className="verify-banner" onClick={() => navigate('/verify')}>
            <span className="verify-banner__icon"><Icon name="shield" size={18} /></span>
            <span className="verify-banner__text">
              <span className="verify-banner__title">{t('أكّد رقم موبايلك عشان تستبدل نقاطك')}</span>
              <span className="verify-banner__hint">{t('خطوة واحدة بكود 6 أرقام')}</span>
            </span>
            <Icon name="chevron-left" size={18} />
          </button>
        )}

        {/* الرصيد */}
        <section className="balance">
          <div className="balance__glow" />
          <span className="balance__label">{t('رصيدك الحالي')}</span>
          <div className="balance__value">
            {formatNum(points)} <small>{t('نقطة')}</small>
          </div>
          <div className="balance__cash">≈ {formatNum(cashValue)} جنيه كاش</div>

          <div className="balance__progress">
            <div className="balance__bar"><span style={{ width: `${progress / milestone * 100}%` }} /></div>
            <span className="balance__next">
              فاضل {formatNum(milestone - progress)} نقطة للمستوى الدهبي
            </span>
          </div>
        </section>

        {/* إزاي تكسب نقاط */}
        <section className="section">
          <div className="section__head"><h2>{t('إزاي تكسب نقاط')}</h2></div>
          <div className="list">
            {EARN_RULES.map((rule) => (
              <div key={rule.title} className="row row--static">
                <span className="row__icon"><Icon name={rule.icon} size={18} /></span>
                <span className="row__text">
                  <span className="row__title">{t(rule.title)}</span>
                  <span className="row__meta">{t(rule.note)}</span>
                </span>
                <span className="row__points">+{rule.points}</span>
              </div>
            ))}
          </div>
        </section>

        <p className="footnote">بلاغات الإعفاء بمساعد الحالة تكسب ثلاثة أرباع نقاط درجة البلاغ بعد الحل.</p>

        {/* الاستبدال */}
        <section className="section">
          <div className="section__head">
            <h2>{t('استبدل نقاطك')}</h2>
            <span className="section__hint">{t('{0} نقطة = 1 جنيه', { 0: formatNum(cashRate) })}</span>
          </div>
          <div className="redeem-grid">
            {REDEEM_OPTIONS.map((option) => (
              <button key={option.id} type="button" className="redeem" onClick={() => openRedeem(option)}>
                <span className="redeem__icon"><Icon name={option.icon} size={22} /></span>
                <span className="redeem__title">{t(option.title)}</span>
                <span className="redeem__desc">{t(option.desc)}</span>
                <span className="redeem__rate">
                  {option.id === 'cash' && t('كل 30 نقطة = 1 جنيه')}
                  {option.id === 'ration' && t('كل 60 نقطة = رغيف')}
                  {option.id === 'net' && t('1500 نقطة = 5 جيجا')}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* العمليات */}
        <section className="section">
          <div className="section__head"><h2>{t('آخر العمليات')}</h2></div>
          <div className="list">
            {transactions.map((tx) => (
              <div key={tx.id} className="row row--static">
                <span className={'row__icon ' + (tx.points >= 0 ? 'is-plus' : 'is-minus')}>
                  {tx.points >= 0 ? <Icon name="arrow-in" size={18} /> : <Icon name="arrow-out" size={18} />}
                </span>
                <span className="row__text">
                  <span className="row__title">{t(tx.title)}</span>
                  <span className="row__meta">{timeAgo(tx.createdAt)}</span>
                </span>
                <span className={'row__points ' + (tx.points >= 0 ? 'is-plus' : 'is-minus')}>
                  {tx.points >= 0 ? '+' : ''}{formatNum(tx.points)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* شيت الاستبدال */}
      {selected && (
        <div className="sheet-backdrop" onClick={() => setSelected(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head">
              <h3>{t('استبدال — {0}', { 0: t(selected.title) })}</h3>
              <button type="button" className="icon-btn icon-btn--light" onClick={() => setSelected(null)} aria-label={t('إغلاق')}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="sheet__body">
              <p className="sheet__note">
                {t('رصيدك {0} نقطة. أقل مبلغ {1} نقطة، والنقاط لازم تكون مضاعفات {2}.', { 0: formatNum(points), 1: selected.min, 2: selected.rate })}
              </p>

              <label className="field">
                <span className="field__label">{t('عدد النقاط')}</span>
                <div className="field__box">
                  <Icon name="star" size={18} className="field__icon" />
                  <input
                    inputMode="numeric"
                    value={amount || ''}
                    onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, '')))}
                  />
                </div>
              </label>

              <div className="chips-row">
                {[selected.min, selected.min * 2, selected.min * 4, Math.floor(points / selected.rate) * selected.rate]
                  .filter((v, i, arr) => v > 0 && v <= points && arr.indexOf(v) === i)
                  .map((v) => (
                    <button key={v} type="button" className="chip chip--pick" onClick={() => setAmount(v)}>
                      {formatNum(v)} نقطة
                    </button>
                  ))}
              </div>

              <div className="convert">
                <span>{t('هتستلم')}</span>
                <strong>
                  {selected.id === 'cash' && t('{0} جنيه', { 0: formatNum(units) })}
                  {selected.id === 'ration' && t('{0} رغيف', { 0: formatNum(units) })}
                  {selected.id === 'net' && t('{0} باقة (5 جيجا)', { 0: formatNum(units) })}
                </strong>
              </div>

              {error && <p className="form-error">{error}</p>}

              <button
                type="button"
                className="btn btn--primary btn--block"
                onClick={confirm}
                disabled={busy || amount < selected.min || amount > points || amount % selected.rate !== 0}
              >
                {busy ? <Icon name="loader" size={18} className="spin" /> : t('تأكيد الاستبدال')}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  )
}
