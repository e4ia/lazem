// تسجيل الدخول / إنشاء حساب.
// الدخول مربوط بالرقم القومي + رقم موبايل مسجل باسم صاحب الرقم + إيميل + باسورد + اسم مستخدم،
// وده اللي بيمنع البلاغات الوهمية.

import { Icon } from '../components/Icon'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogoLockup } from '../components/Logo'
import { useApp } from '../store'
import type { DemoRole } from '../api'
import { isValidEmail, isValidPhone, isValidUsername, parseNationalId } from '../nationalId'
import { t } from '../i18n'

type Mode = 'login' | 'signup'

export function Auth() {
  const navigate = useNavigate()
  const { signIn, signUp, demoLogin } = useApp()

  const [mode, setMode] = useState<Mode>('login')
  const [nationalId, setNationalId] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<'' | 'form' | DemoRole>('')

  const idInfo = parseNationalId(nationalId)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}

    if (!idInfo) next.nationalId = t('اكتب رقم قومي صحيح مكوّن من 14 رقم')
    if (mode === 'signup') {
      if (!isValidPhone(phone)) next.phone = t('رقم الموبايل لازم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015')
      if (!isValidEmail(email)) next.email = t('اكتب إيميل صحيح')
      if (!isValidUsername(username)) next.username = t('الاسم من 3 لـ 20 حرف إنجليزي أو رقم أو _')
    }
    if (password.length < 6) next.password = t('الباسورد 6 حروف على الأقل')

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setBusy('form')
    try {
      if (mode === 'login') await signIn(nationalId, password, needsTwoFactor ? twoFactorCode : undefined)
      else await signUp({ nationalId, phone, email, password, username })
      navigate('/home', { replace: true })
    } catch (err) {
      // السيرفر بيطلب كود المصادقة الثنائية لو الحساب مفعّل عنده
      const payload = (err as Error & { data?: { twoFactor?: boolean } }).data
      if (payload?.twoFactor) setNeedsTwoFactor(true)
      setErrors({ form: err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني') })
    } finally {
      setBusy('')
    }
  }

  async function demo(role: DemoRole) {
    setBusy(role)
    try {
      await demoLogin(role)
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
    <div className="auth">
      <div className="auth__hero">
        <LogoLockup markSize={92} wordSize={40} taglineSize={12.5} />
      </div>

      <div className="auth__card">
        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => { setMode('login'); setErrors({}) }}
          >{t('تسجيل الدخول')}</button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? 'is-active' : ''}
            onClick={() => { setMode('signup'); setErrors({}) }}
          >{t('حساب جديد')}</button>
        </div>

        {errors.form && <p className="form-error">{errors.form}</p>}

        <form onSubmit={submit} noValidate>
          <label className="field">
            <span className="field__label">{t('الرقم القومي')}</span>
            <div className={'field__box' + (errors.nationalId ? ' has-error' : '')}>
              <Icon name="id" size={19} className="field__icon" />
              <input
                inputMode="numeric"
                autoComplete="username"
                placeholder={t('أدخل 14 رقم')}
                maxLength={14}
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value.replace(/\D/g, ''))}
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

          {mode === 'signup' && (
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

          <button type="submit" className="btn btn--primary btn--block" disabled={busy === 'form'}>
            {busy === 'form' ? <Icon name="loader" size={20} className="spin" /> : mode === 'login' ? t('دخول') : t('إنشاء الحساب')}
          </button>
        </form>

        <div className="auth__demo">
          <span>{t('دخول تجريبي سريع')}</span>
          <div className="auth__demo-btns">
            {([
              ['citizen', t('مواطن')],
              ['staff', t('موظف')],
              ['police', t('شرطي')],
              ['teacher', t('مدرس')],
              ['student', t('طالب')],
              ['tourist', t('سائح')],
              ['support', t('دعم')],
              ['dev', t('مطوّر')],
              ['committee', t('لجنة')],
            ] as [DemoRole, string][]).map(([role, label]) => (
              <button key={role} type="button" className="btn btn--soft btn--sm" onClick={() => demo(role)} disabled={!!busy}>
                {busy === role ? <Icon name="loader" size={16} className="spin" /> : label}
              </button>
            ))}
          </div>
        </div>

        <p className="auth__terms">
          <Icon name="shield-check" size={15} />{t('البيانات في النسخة دي تجريبية ومحفوظة على السيرفر المحلي.')}</p>
      </div>
    </div>
  )
}
