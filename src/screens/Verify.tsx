// تأكيد رقم الموبايل برمز OTP.
// الخطوات: نبعت كود 6 أرقام (صلاحيته 5 دقايق) → المستخدم يكتبه → السيرفر يتحقق.
// في النسخة التجريبية مفيش رسالة SMS بتتبعت فعلًا، فالكود بيظهر على الشاشة
// ومكتوب تحته بالعربي إن ده كود عرض وإن الإرسال الحقيقي محتاج مزوّد SMS.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type OtpRequest, type VerifyStatus } from '../api'
import { useApp } from '../store'
import { t } from '../i18n'

export function VerifyScreen() {
  const navigate = useNavigate()
  const { refresh } = useApp()

  const [status, setStatus] = useState<VerifyStatus | null>(null)
  const [otp, setOtp] = useState<OtpRequest | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [wait, setWait] = useState(0) // ثواني قبل ما يطلب كود جديد
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api.verifyStatus().then(setStatus).catch((e: Error) => setError(e.message))
  }, [])

  // عدّاد إعادة الإرسال
  useEffect(() => {
    if (wait <= 0) return
    const t = setInterval(() => setWait((w) => Math.max(0, w - 1)), 1000)
    return () => clearInterval(t)
  }, [wait])

  async function send() {
    setBusy(true)
    setError('')
    try {
      const res = await api.requestOtp()
      setOtp(res)
      setWait(res.cooldownSeconds)
      setCode('')
      setTimeout(() => inputRef.current?.focus(), 80)
    } catch (e) {
      const message = (e as Error).message
      setError(message)
      // لو السيرفر قال استنى، نقرأ الرقم من الرسالة ونشغّل العدّاد
      const m = message.match(/(\d+)/)
      if (m) setWait(Number(m[1]))
    } finally {
      setBusy(false)
    }
  }

  async function confirm() {
    if (code.trim().length !== 6) {
      setError(t('اكتب الكود 6 أرقام.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await api.confirmOtp(code.trim())
      await refresh() // المستخدم بقى متأكد في حالة التطبيق كلها
      setDone(true)
      setOtp(null)
      setStatus({
        ...(status as VerifyStatus),
        verified: true,
        verifiedAt: res.user.verifiedAt ?? new Date().toISOString(),
        pending: false,
      })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const verified = done || status?.verified

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader
        title={t('تأكيد رقم الموبايل')}
        subtitle={t('خطوة أمان قبل استبدال النقاط')}
        onBack={() => navigate('/settings')}
      />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}

        {verified ? (
          <>
            <section className="verify-done">
              <span className="verify-done__icon"><Icon name="check-circle" size={34} /></span>
              <h2>{t('رقمك اتأكد')}</h2>
              <p className="verify-done__phone" dir="ltr">{status?.phone ?? ''}</p>
              <p className="verify-done__note">{t('دلوقتي تقدر تستبدل نقاطك بفلوس أو تموين أو إنترنت من محفظة النقاط.')}</p>
            </section>

            <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/wallet')}>
              <Icon name="wallet" size={18} />{t('روح للمحفظة')}</button>
          </>
        ) : (
          <>
            <section className="card card--pad">
              <div className="verify-head">
                <span className="row__icon"><Icon name="phone" size={18} /></span>
                <div>
                  <span className="verify-head__label">{t('هنبعت الكود على')}</span>
                  <strong className="verify-head__phone" dir="ltr">{status?.phone ?? '—'}</strong>
                </div>
              </div>
              <p className="verify-rules">{t('كود من 6 أرقام، صلاحيته 5 دقايق، و5 محاولات بس. لو الكود خلص، اطلب واحد جديد.')}</p>

              <button type="button" className="btn btn--primary btn--block" disabled={busy || wait > 0} onClick={send}>
                <Icon name="send" size={18} />
                {wait > 0 ? t('استنى {0} ثانية', { 0: wait }) : otp ? t('ابعت كود جديد') : t('ابعت الكود')}
              </button>
            </section>

            {/* كود الديمو: بيظهر بس في وضع التجربة، ومكتوب تحته بصراحة إنه مش رسالة */}
            {otp?.demoCode && (
              <section className="otp-demo">
                <span className="otp-demo__tag">{t('كود النسخة التجريبية')}</span>
                <strong className="otp-demo__code" dir="ltr">{otp.demoCode}</strong>
                <p className="otp-demo__note">{t('مفيش رسالة SMS اتبعتت. النسخة دي مش موصّلة ببوابة إرسال، فالكود بيظهر هنا بدل الموبايل. النسخة الحقيقية بتبعت الرسالة من مزوّد SMS متعاقد عليه.')}</p>
              </section>
            )}

            {otp && (
              <section className="section">
                <div className="section__head"><h2>{t('اكتب الكود')}</h2></div>
                <label className="field">
                  <span className="field__label">{t('الكود اللي وصلك')}</span>
                  <span className="field__box">
                    <input
                      ref={inputRef}
                      dir="ltr"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="______"
                      className="otp-input"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </span>
                </label>
                <button type="button" className="btn btn--success btn--block" disabled={busy || code.length !== 6} onClick={confirm}>
                  <Icon name="check" size={18} />{t('تأكيد الكود')}</button>
              </section>
            )}

            <p className="tour-note">
              <Icon name="shield" size={14} />{t('التأكيد بيمنع إن حد يستبدل نقاطك لو مسك جهازك. بنحفظ الكود مشفّر على السيرفر، ومش بنرجّعه تاني لأي حد.')}</p>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  )
}
