// تسجيل الدخول / إنشاء حساب.
// الدخول مربوط بالرقم القومي + رقم موبايل مسجل باسم صاحب الرقم + إيميل + باسورد + اسم مستخدم،
// وده اللي بيمنع البلاغات الوهمية.

import { Icon } from '../components/Icon'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogoLockup } from '../components/Logo'
import { useApp } from '../store'
import { api, type DemoRole, type SignupPending, type User } from '../api'
import countryCodes from '../shared/country-codes.json'
import { AGENCIES } from '../agencies'
import { isValidEmail, isValidPhone, isValidUsername, parseNationalId } from '../nationalId'
import { t } from '../i18n'

type Mode = 'login' | 'signup' | 'tourist'
const DEMO_ONLY_NOTICE = 'نسخة تجريبية: ممنوع استخدام مستندات حقيقية أو بيانات مواطنين حقيقيين.'
const countryNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('ar', { type: 'region' }) : null
const countries = countryCodes.filter((code) => code !== 'EG').map((code) => ({ code, name: countryNames?.of(code) || code })).sort((a, b) => a.name.localeCompare(b.name, 'ar'))
const dashboard = (role: User['role']) => role === 'citizen' ? '/home' : role === 'staff' ? '/staff' : `/dashboard/${role}`
const readPhoto = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = reject
  reader.readAsDataURL(file)
})

export function Auth() {
  const navigate = useNavigate()
  const { signIn, signUp, verifySignup, signUpTourist, demoLogin } = useApp()

  const [mode, setMode] = useState<Mode>('login')
  const [nationalId, setNationalId] = useState('')
  const [demoEnabled, setDemoEnabled] = useState(false)
  const [demoAgency, setDemoAgency] = useState('')
  const [touristEnabled, setTouristEnabled] = useState(false)
  const [foreignLogin, setForeignLogin] = useState(false)
  const [countryCode, setCountryCode] = useState('')
  const [passportPhoto, setPassportPhoto] = useState<File | null>(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<'' | 'form' | DemoRole>('')
  // خطوة تأكيد رقم الموبايل بعد التسجيل — الحساب مش بيفتح قبلها
  const [pending, setPending] = useState<SignupPending | null>(null)
  const [verifyCode, setVerifyCode] = useState('')
  const [verifyNotice, setVerifyNotice] = useState('')

  useEffect(() => {
    api.authOptions().then((options) => {
      setDemoEnabled(options.demo)
      setTouristEnabled(options.touristEnrollment)
    }).catch(() => {})
  }, [])

  const foreign = mode === 'tourist' || (mode === 'login' && foreignLogin)
  const idInfo = foreign ? null : parseNationalId(nationalId, demoEnabled)

  function selectMode(next: Mode) {
    setMode(next); setErrors({}); setNationalId(''); setPassword(''); setShowPassword(false)
    setForeignLogin(false); setCountryCode(''); setPassportPhoto(null); setAcknowledged(false)
    setNeedsTwoFactor(false); setTwoFactorCode('')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}

    if (foreign) {
      if (!countryCode) next.countryCode = 'اختار بلد إصدار الهوية.'
      if (!/^[a-z0-9][a-z0-9 -]{2,22}[a-z0-9]$/i.test(nationalId.trim()) || !/^[a-z0-9]{4,20}$/i.test(nationalId.replace(/[ -]/g, ''))) next.nationalId = 'اكتب رقم هوية تجريبي من ٤ إلى ٢٠ حرفًا إنجليزيًا أو رقمًا.'
    } else if (!idInfo) next.nationalId = t('اكتب رقم قومي صحيح مكوّن من 14 رقم')
    if (mode === 'tourist') {
      if (!passportPhoto || !['image/jpeg', 'image/png'].includes(passportPhoto.type) || passportPhoto.size > 2 * 1024 * 1024) next.passport = 'اختار صورة اختبار بصيغة JPEG أو PNG وبحجم لا يتعدى ٢ ميجابايت.'
      if (!acknowledged) next.acknowledged = 'أكّد إن كل البيانات والصورة تجريبية.'
      if (!isValidUsername(username)) next.username = t('الاسم من 3 لـ 20 حرف إنجليزي أو رقم أو _')
    }
    if (mode === 'signup') {
      if (!isValidPhone(phone)) next.phone = t('رقم الموبايل لازم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015')
      if (!isValidEmail(email)) next.email = t('اكتب إيميل صحيح')
      if (!isValidUsername(username)) next.username = t('الاسم من 3 لـ 20 حرف إنجليزي أو رقم أو _')
    }
    // الطول الأدنى للتسجيل بس — الدخول بيقبل كلمة المرور القديمة زي ما هي (حسابات الديمو 123456)
    if (password.length > 128) next.password = 'كلمة المرور أطول من الحد.'
    else if (mode !== 'login' && password.length < (mode === 'tourist' ? 8 : 12)) {
      next.password = mode === 'tourist' ? 'كلمة المرور من ٨ إلى ١٢٨ حرف.' : 'كلمة المرور من ١٢ إلى ١٢٨ حرف.'
    }

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setBusy('form')
    try {
      if (mode === 'login') {
        const user = await signIn(nationalId.trim(), password, needsTwoFactor ? twoFactorCode : undefined, foreign ? countryCode : undefined)
        navigate(dashboard(user.role), { replace: true })
      } else if (mode === 'tourist' && passportPhoto) {
        const user = await signUpTourist({ nationalId, countryCode, username, password, passportPhoto: await readPhoto(passportPhoto), prototypeAcknowledged: acknowledged })
        setPassportPhoto(null)
        navigate(dashboard(user.role), { replace: true })
      } else {
        // الحساب بيتعمل معلّق، والجلسة بتتفتح بعد كود الموبايل
        const res = await signUp({ nationalId, phone, email, password, username })
        setPending(res)
        setVerifyCode('')
        setVerifyNotice('')
      }
    } catch (err) {
      // السيرفر بيطلب كود المصادقة الثنائية لو الحساب مفعّل عنده
      const payload = (err as Error & { data?: { twoFactor?: boolean; pendingVerification?: boolean; phone?: string } }).data
      if (payload?.twoFactor) setNeedsTwoFactor(true)
      if (payload?.pendingVerification) {
        setPending({ pending: true, phone: payload.phone ?? '', expiresInSeconds: 300, maxAttempts: 5, cooldownSeconds: 60, channel: 'sms', message: 'حسابك مستني تأكيد رقم الموبايل.' })
        setVerifyCode('')
        setVerifyNotice('اكتب الكود اللي وصلك على الموبايل، أو اطلب كود جديد.')
      }
      setErrors({ form: err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني') })
    } finally {
      setBusy('')
    }
  }

  // تأكيد كود التسجيل: هنا بس بتتفتح الجلسة
  async function verify(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    if (!/^\d{6}$/.test(verifyCode)) return setErrors({ form: t('اكتب الكود ٦ أرقام.') })
    setBusy('form')
    try {
      await verifySignup(nationalId.trim(), verifyCode)
      setPending(null)
      navigate('/home', { replace: true })
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني') })
    } finally {
      setBusy('')
    }
  }

  async function resend() {
    setBusy('form')
    setErrors({})
    try {
      const res = await api.signupResend({ nationalId: nationalId.trim() })
      setPending(res)
      setVerifyNotice(res.message)
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني') })
    } finally {
      setBusy('')
    }
  }

  if (pending) {
    return (
      <div className="auth">
        <div className="auth__hero"><LogoLockup markSize={92} wordSize={40} taglineSize={12.5} /></div>
        <div className="auth__card">
          <h2 style={{ fontSize: 18, fontWeight: 800, textAlign: 'center', marginBottom: 6 }}>{t('تأكيد رقم الموبايل')}</h2>
          <p className="prototype-notice"><Icon name="shield-check" size={17} /> {t('الحساب مش هيفتح قبل ما تتأكد إن رقم الموبايل بتاعك.')}</p>
          {pending.phone && <p className="field__hint" style={{ textAlign: 'center' }}>{t('الكود اتبعت لرقم')} <bdi dir="ltr">{pending.phone}</bdi></p>}
          {pending.demoCode && (
            <p className="alert alert--ok" style={{ textAlign: 'center' }}>
              {t('كود العرض (مفيش SMS في النسخة التجريبية)')}: <bdi dir="ltr"><strong>{pending.demoCode}</strong></bdi>
            </p>
          )}
          {verifyNotice && <p className="field__hint" style={{ textAlign: 'center' }}>{verifyNotice}</p>}
          {errors.form && <p className="form-error">{errors.form}</p>}
          <form onSubmit={verify} noValidate>
            <label className="field">
              <span className="field__label">{t('كود التأكيد')}</span>
              <div className="field__box">
                <Icon name="lock" size={19} className="field__icon" />
                <input
                  dir="ltr"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="______"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
              <span className="field__hint">{t('٦ أرقام. الكود صالح ٥ دقايق.')}</span>
            </label>
            <button type="submit" className="btn btn--primary btn--block" disabled={busy === 'form'}>
              {busy === 'form' ? <Icon name="loader" size={20} className="spin" /> : t('تأكيد وفتح الحساب')}
            </button>
          </form>
          <button type="button" className="btn btn--ghost btn--block" style={{ marginTop: 10 }} disabled={busy === 'form'} onClick={resend}>
            {t('إعادة إرسال الكود')}
          </button>
          <button type="button" className="btn btn--ghost btn--block" style={{ marginTop: 10 }} disabled={busy === 'form'} onClick={() => { setPending(null); setErrors({}); selectMode('login') }}>
            {t('رجوع لتسجيل الدخول')}
          </button>
        </div>
      </div>
    )
  }

  async function demo(role: DemoRole, agencyId?: string) {
    setBusy(role)
    try {
      await demoLogin(role, agencyId)
      // المواطن للرئيسية، وكل دور تاني على لوحته
      const target = role === 'citizen' ? '/home' : role === 'staff' ? '/staff' : `/dashboard/${role}`
      navigate(target, { replace: true })
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني') })
    } finally {
      setBusy('')
    }
  }

  return (
    <div className={mode === 'tourist' ? 'auth auth--tourist' : 'auth'}>
      <div className="auth__hero">
        <LogoLockup markSize={mode === 'tourist' ? 46 : 92} wordSize={mode === 'tourist' ? 28 : 40} taglineSize={12.5} />
      </div>

      <div className="auth__card">
        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => selectMode('login')} disabled={!!busy}
          >{t('تسجيل الدخول')}</button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? 'is-active' : ''}
            onClick={() => selectMode('signup')} disabled={!!busy}
          >{t('حساب جديد')}</button>
          {touristEnabled && <button type="button" role="tab" aria-selected={mode === 'tourist'} className={mode === 'tourist' ? 'is-active' : ''} disabled={!!busy} onClick={() => selectMode('tourist')}>{t('سائح')}</button>}
        </div>

        <p className="prototype-notice"><Icon name="shield-check" size={17} /> {DEMO_ONLY_NOTICE}</p>
        {mode === 'login' && touristEnabled && <label className="prototype-check">
          <input type="checkbox" checked={foreignLogin} disabled={!!busy} onChange={(e) => {
            setForeignLogin(e.target.checked); setNationalId(''); setErrors({}); setNeedsTwoFactor(false); setTwoFactorCode('')
          }} /> الدخول بهوية أجنبية
        </label>}
        {errors.form && <p className="form-error">{errors.form}</p>}

        <form onSubmit={submit} noValidate>
          {foreign && <label className="field">
            <span className="field__label">بلد إصدار الهوية (رمز الدولة)</span>
            <div className="field__box"><Icon name="globe" size={19} />
              <select value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
                <option value="">اختار الدولة</option>
                {countries.map(({ code, name }) => <option key={code} value={code}>{name} ({code})</option>)}
              </select>
            </div>
            {errors.countryCode && <span className="field__error">{errors.countryCode}</span>}
          </label>}
          <label className="field">
            <span className="field__label">{foreign ? 'رقم الهوية الأجنبية التجريبي' : t('الرقم القومي')}</span>
            <div className={'field__box' + (errors.nationalId ? ' has-error' : '')}>
              <Icon name="id" size={19} className="field__icon" />
              <input
                inputMode={foreign ? 'text' : 'numeric'}
                autoComplete="username"
                placeholder={foreign ? 'TEST-0001' : t('أدخل 14 رقم')}
                maxLength={foreign ? 24 : 14}
                value={nationalId}
                onChange={(e) => setNationalId(foreign ? e.target.value.replace(/[^a-z0-9 -]/gi, '').toUpperCase() : e.target.value.replace(/\D/g, ''))}
              />
            </div>
            {errors.nationalId && <span className="field__error">{errors.nationalId}</span>}
            {idInfo && !errors.nationalId && (
              <span className="field__hint">
                مواليد {idInfo.birth} · {idInfo.governorate} · {idInfo.gender}
              </span>
            )}
          </label>

          {mode === 'signup' && (
            <>
              <label className="field">
                <span className="field__label">{t('رقم الموبايل')}</span>
                <div className={'field__box' + (errors.phone ? ' has-error' : '')}>
                  <Icon name="phone" size={19} className="field__icon" />
                  <input
                    inputMode="tel"
                    placeholder="01xxxxxxxxx"
                    maxLength={11}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
                {errors.phone && <span className="field__error">{errors.phone}</span>}
              </label>

              <label className="field">
                <span className="field__label">{t('البريد الإلكتروني')}</span>
                <div className={'field__box' + (errors.email ? ' has-error' : '')}>
                  <Icon name="mail" size={19} className="field__icon" />
                  <input
                    type="email"
                    dir="ltr"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {errors.email && <span className="field__error">{errors.email}</span>}
              </label>
            </>
          )}

          <label className="field">
            <span className="field__label">{t('كلمة المرور')}</span>
            <div className={'field__box' + (errors.password ? ' has-error' : '')}>
              <Icon name="lock" size={19} className="field__icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                maxLength={128}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="field__eye"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? t('إخفاء كلمة المرور') : t('إظهار كلمة المرور')}
              >
                {showPassword ? <Icon name="eye-off" size={18} /> : <Icon name="eye" size={18} />}
              </button>
            </div>
            {errors.password && <span className="field__error">{errors.password}</span>}
          </label>

          {mode === 'login' && needsTwoFactor && (
            <label className="field">
              <span className="field__label">{t('كود المصادقة الثنائية')}</span>
              <span className="field__box">
                <Icon name="lock" size={19} className="field__icon" />
                <input
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="______"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </span>
              <span className="field__hint">{t('6 أرقام من تطبيق المصادقة على موبايلك.')}</span>
            </label>
          )}

          {mode !== 'login' && (
            <label className="field">
              <span className="field__label">{t('اسم المستخدم')}</span>
              <div className={'field__box' + (errors.username ? ' has-error' : '')}>
                <Icon name="at" size={19} className="field__icon" />
                <input
                  dir="ltr"
                  placeholder="moheeb"
                  maxLength={20}
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                />
              </div>
              {errors.username ? (
                <span className="field__error">{errors.username}</span>
              ) : (
                <span className="field__hint">حسابك هيظهر للناس كـ @{username || 'moheeb'}</span>
              )}
            </label>
          )}

          {mode === 'tourist' && <>
            <label className="field">
              <span className="field__label">صورة جواز سفر تجريبية</span>
              <div className="field__box"><input type="file" accept="image/jpeg,image/png" onChange={(e) => setPassportPhoto(e.target.files?.[0] ?? null)} /></div>
              <span className="field__hint">JPEG أو PNG، حتى ٢ ميجابايت. الصورة بتتفحص ومش بتتخزّن.</span>
              {errors.passport && <span className="field__error">{errors.passport}</span>}
            </label>
            <label className="prototype-check"><input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} /> البيانات والصورة للاختبار فقط.</label>
            {errors.acknowledged && <p className="form-error">{errors.acknowledged}</p>}
          </>}

          <button type="submit" className="btn btn--primary btn--block" disabled={busy === 'form'}>
            {busy === 'form' ? <Icon name="loader" size={20} className="spin" /> : mode === 'login' ? t('دخول') : t('إنشاء الحساب')}
          </button>
        </form>

        {demoEnabled && mode !== 'tourist' && <div className="auth__demo">
          <span>{t('دخول تجريبي سريع')}</span>
          <div className="auth__demo-btns">
            {([
              ['citizen', t('مواطن')],
              ['staff', t('موظف')],
              ['teacher', t('مدرس')],
              ['student', t('طالب')],
              ['support', t('دعم')],
              ['dev', t('مطوّر')],
              ['committee', t('لجنة')],
            ] as [DemoRole, string][]).map(([role, label]) => (
              <button key={role} type="button" className="btn btn--soft btn--sm" onClick={() => demo(role)} disabled={!!busy}>
                {busy === role ? <Icon name="loader" size={16} className="spin" /> : label}
              </button>
            ))}
          </div>
          <details className="auth-agencies">
            <summary>{t('تجربة طابور جهة')}</summary>
            <div className="field"><label className="field__label" htmlFor="demo-agency">{t('الجهة')}</label><div className="field__box">
              <select id="demo-agency" value={demoAgency} disabled={!!busy} onChange={(e) => setDemoAgency(e.target.value)}>
                <option value="">{t('اختار الجهة')}</option>
                {[...AGENCIES].sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((agency) => <option key={agency.id} value={agency.id}>{agency.name}</option>)}
              </select>
            </div></div>
            <button type="button" className="btn btn--soft btn--sm" disabled={!demoAgency || !!busy} onClick={() => demo('staff', demoAgency)}>{t('ادخل كموظف تجريبي للجهة')}</button>
          </details>
        </div>}

        <p className="auth__terms">
          <Icon name="shield-check" size={15} />{t('البيانات في النسخة دي تجريبية ومحفوظة على السيرفر المحلي.')}</p>
      </div>
    </div>
  )
}
