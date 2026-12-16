// أمان الحساب: تنزيل بياناتي، المصادقة الثنائية، وحذف الحساب.
// كل حاجة هنا ليها أثر حقيقي على السيرفر — مفيش أزرار للديكور.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type SecurityInfo } from '../api'
import { setToken } from '../api'
import { useApp } from '../store'
import { t } from '../i18n'

export function AccountSecurityScreen() {
  const navigate = useNavigate()
  const { signOut } = useApp()
  const [info, setInfo] = useState<SecurityInfo | null>(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState('')

  // المصادقة الثنائية
  const [setup, setSetup] = useState<{ secret: string; otpauth: string; demoCode?: string } | null>(null)
  const [code, setCode] = useState('')

  // حذف الحساب
  const [confirmText, setConfirmText] = useState('')
  const [password, setPassword] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 4000) }

  useEffect(() => {
    api.security().then(setInfo).catch((e: Error) => setError(e.message))
  }, [])

  async function download() {
    setBusy('export')
    setError('')
    try {
      const data = await api.exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `lazem-my-data-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      flash(t('اتنزّل ملف بكل بياناتك.'))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  async function startSetup() {
    setBusy('setup')
    setError('')
    try {
      const res = await api.setup2fa()
      setSetup(res)
      setCode(res.demoCode ?? '')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  async function enable() {
    setBusy('enable')
    setError('')
    try {
      const res = await api.enable2fa(code)
      setInfo((prev) => (prev ? { ...prev, twoFactor: res.twoFactor } : prev))
      setSetup(null)
      setCode('')
      flash(res.message)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  async function disable() {
    setBusy('disable')
    setError('')
    try {
      const res = await api.disable2fa(code)
      setInfo((prev) => (prev ? { ...prev, twoFactor: res.twoFactor } : prev))
      setCode('')
      flash(res.message)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  async function remove() {
    setBusy('delete')
    setError('')
    try {
      await api.deleteAccount(password, confirmText)
      setToken(null)
      await signOut().catch(() => {})
      navigate('/login', { replace: true })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('أمان الحساب')} subtitle={t('بياناتك، المصادقة الثنائية، وحذف الحساب')} onBack={() => navigate('/settings')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {toast && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {toast}</p>}

        {/* تنزيل البيانات */}
        <section className="section">
          <div className="section__head"><h2>{t('بياناتي')}</h2></div>
          <div className="card card--pad">
            <p className="set-note">{t('بنجمع لك كل اللي التطبيق محفوظ عنك في ملف JSON: حسابك، بلاغاتك، نقاطك وحركاتها، عيلتك، أجهزتك، تذاكر الدعم، ومبادراتك. الباسورد وسر المصادقة مش بيتصدّروا لأنهم مشفّرين.')}</p>
            <button type="button" className="btn btn--primary btn--block" disabled={busy === 'export'} onClick={download}>
              <Icon name="file" size={18} /> {busy === 'export' ? t('بيجهّز الملف…') : t('نزّل بياناتي (JSON)')}
            </button>
          </div>
        </section>

        {/* المصادقة الثنائية */}
        <section className="section">
          <div className="section__head">
            <h2>{t('المصادقة الثنائية')}</h2>
            <span className={'chip ' + (info?.twoFactor ? 'chip--resolved' : 'chip--review')}>
              {info?.twoFactor ? t('شغالة') : t('مقفولة')}
            </span>
          </div>
          <div className="card card--pad">
            <p className="set-note">{t('كود 6 أرقام من تطبيق مصادقة (Google Authenticator أو أي تطبيق TOTP) مع الباسورد كل دخول. مفيش رسالة SMS في النسخة دي، والكود بيتحسب من سر مخزّن على السيرفر.')}</p>

            {info?.twoFactor ? (
              <>
                <label className="field">
                  <span className="field__label">{t('كود من التطبيق عشان تقفلها')}</span>
                  <span className="field__box">
                    <input dir="ltr" inputMode="numeric" maxLength={6} value={code} placeholder="______"
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                  </span>
                </label>
                <button type="button" className="btn btn--danger btn--block" disabled={busy === 'disable' || code.length !== 6} onClick={disable}>
                  {busy === 'disable' ? '…' : t('اقفل المصادقة الثنائية')}
                </button>
              </>
            ) : setup ? (
              <>
                <div className="otp-demo">
                  <span className="otp-demo__tag">{t('السر')}</span>
                  <strong className="otp-demo__code" dir="ltr" style={{ letterSpacing: 2, fontSize: 16 }}>{setup.secret}</strong>
                  <p className="otp-demo__note">{t('ضيف السر ده في تطبيق المصادقة. في وضع الديمو بنعرض الكود الحالي تحت عشان تجرب من غير تطبيق — في النسخة الحقيقية الكود بيظهر في التطبيق بس.')}</p>
                  {setup.demoCode && <strong className="otp-demo__code" dir="ltr">{setup.demoCode}</strong>}
                </div>
                <label className="field">
                  <span className="field__label">{t('الكود اللي في التطبيق')}</span>
                  <span className="field__box">
                    <input dir="ltr" inputMode="numeric" maxLength={6} value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                  </span>
                </label>
                <button type="button" className="btn btn--success btn--block" disabled={busy === 'enable' || code.length !== 6} onClick={enable}>
                  <Icon name="check" size={18} /> {busy === 'enable' ? '…' : t('فعّل المصادقة الثنائية')}
                </button>
              </>
            ) : (
              <button type="button" className="btn btn--primary btn--block" disabled={busy === 'setup'} onClick={startSetup}>
                <Icon name="lock" size={18} /> {busy === 'setup' ? '…' : t('ابدأ الإعداد')}
              </button>
            )}
          </div>
        </section>

        {/* حذف الحساب */}
        <section className="section">
          <div className="section__head"><h2>{t('حذف الحساب')}</h2></div>
          <div className="card card--pad card--danger">
            <p className="set-note">{t('حذف الحساب بيمسح كل حاجة نهائي من قاعدة البيانات: بياناتك، بلاغاتك، نقاطك، تذاكرك، وأجهزتك. مفيش رجوع بعد التأكيد.')}</p>
            {!deleteOpen ? (
              <button type="button" className="btn btn--danger btn--block" onClick={() => setDeleteOpen(true)}>
                <Icon name="trash" size={18} />{t('احذف حسابي')}</button>
            ) : (
              <>
                <label className="field">
                  <span className="field__label">{t('اكتب «احذف حسابي» للتأكيد')}</span>
                  <span className="field__box">
                    <input value={confirmText} placeholder={t('احذف حسابي')} onChange={(e) => setConfirmText(e.target.value)} />
                  </span>
                </label>
                <label className="field">
                  <span className="field__label">{t('كلمة المرور')}</span>
                  <span className="field__box">
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </span>
                </label>
                <div className="sheet-actions">
                  <button type="button" className="btn btn--ghost" onClick={() => { setDeleteOpen(false); setPassword(''); setConfirmText('') }}>{t('إلغاء')}</button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    disabled={busy === 'delete' || confirmText.trim() !== t('احذف حسابي') || !password}
                    onClick={remove}
                  >
                    {busy === 'delete' ? '…' : t('احذف نهائي')}
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  )
}
