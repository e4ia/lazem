// الإعدادات: الحركة والسبلاش، الإشعارات، اللغة والمحافظة، الخصوصية، التخزين، وعن التطبيق.
// كل تغيير بيتحفظ على السيرفر فورًا (PATCH /api/settings) وبيطبّق على الجهاز في نفس اللحظة.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type Settings, type SettingsData } from '../api'
import { useApp } from '../store'
import { setLangGlobal, LANGS, t } from '../i18n'
import { useTheme, type ThemeMode } from '../theme'
import { askPermission, permission, playChime, showOnDevice, subscribeToPush } from '../notify'

const ANIM_KEY = 'lazem.animations'
const SPLASH_KEY = 'lazem.splash'
const CACHE_PREFIX = 'lazem.cache.'

// حجم اللي التطبيق حافظه على الجهاز فعليًا (localStorage)
function storageBytes() {
  let total = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key) continue
      total += (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2
    }
  } catch { /* التخزين مقفول */ }
  return total
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return t('{0} بايت', { 0: bytes })
  if (bytes < 1024 * 1024) return t('{0} كيلوبايت', { 0: Math.round(bytes / 1024) })
  return t('{0} ميجا', { 0: (bytes / 1024 / 1024).toFixed(1) })
}

// الإعدادات بتتطبّق على الحركة في السبلاش من localStorage
function applyLocal(settings: Settings) {
  try {
    if (settings.animations === 'auto') localStorage.removeItem(ANIM_KEY)
    else localStorage.setItem(ANIM_KEY, settings.animations === 'on' ? 'on' : 'off')
    localStorage.setItem(SPLASH_KEY, settings.splash)
  } catch { /* مش مشكلة */ }
}

export function SettingsScreen() {
  const { user } = useApp()
  const { mode, setMode } = useTheme()
  const [devicePerm, setDevicePerm] = useState(permission())
  const [deviceBusy, setDeviceBusy] = useState(false)
  const navigate = useNavigate()
  const [data, setData] = useState<SettingsData | null>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [cacheBytes, setCacheBytes] = useState(0)
  const [aiKey, setAiKey] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [freed, setFreed] = useState<number | null>(null)

  useEffect(() => {
    api.settings()
      .then((res) => { setData(res); applyLocal(res.settings) })
      .catch((e: Error) => setError(e.message))
    setCacheBytes(storageBytes())
  }, [])

  async function update(patch: Partial<Settings>) {
    if (!data) return
    const next = { ...data.settings, ...patch }
    setData({ ...data, settings: next })
    applyLocal(next)
    setSaved(false)
    try {
      const res = await api.saveSettings(patch)
      setData((prev) => (prev ? { ...prev, settings: res.settings } : prev))
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  // حفظ مفتاح الذكاء الاصطناعي: بيتبعت للسيرفر مرة واحدة وبس، ومش بيرجع تاني للفرونت
  async function saveAiKey(value: string | null) {
    setAiBusy(true)
    setError('')
    try {
      const res = await api.saveSettings({ aiKey: value })
      setData((prev) => (prev ? { ...prev, ai: res.ai } : prev))
      setAiKey('')
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setAiBusy(false)
    }
  }

  function clearCache() {
    const before = storageBytes()
    try {
      const keys: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith(CACHE_PREFIX)) keys.push(key)
      }
      keys.forEach((k) => localStorage.removeItem(k))
    } catch { /* مش مشكلة */ }
    const after = storageBytes()
    setCacheBytes(after)
    setFreed(Math.max(0, before - after))
    setTimeout(() => setFreed(null), 3200)
  }

  const s = data?.settings

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('الإعدادات')} subtitle={t('تحكّم في التطبيق زي ما يريحك')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {saved && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {t('اتحفظ')}</p>}

        {s && (
          <>
            {/* الحركة */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="sparkles" size={16} /> {t('الحركة والسبلاش')}</div>
              <div className="set-group__body">
                <div className="set-row">
                  <div className="set-row__text">
                    <span className="set-row__label">{t('تشغيل الحركة')}</span>
                    <span className="set-row__hint">{t('حركة البتلات وشريط التحميل في السبلاش')}</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={s.animations !== 'off'}
                    className={'toggle' + (s.animations !== 'off' ? ' is-on' : '')}
                    onClick={() => update({ animations: s.animations === 'off' ? 'on' : 'off' })}
                  >
                    <span />
                  </button>
                </div>
                <div className="set-row set-row--stack">
                  <span className="set-row__label">{t('طول شاشة البداية')}</span>
                  <div className="seg">
                    {([['full', t('كامل')], ['short', t('مختصر')]] as const).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={'seg__item' + (s.splash === id ? ' is-active' : '')}
                        onClick={() => update({ splash: id })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="set-row__hint">{t('الكامل بيشغّل الحركة كلها (~٣ ثواني) والمختصر بيسيب «تخطي» بعد ثانية.')}</span>
                </div>
              </div>
            </section>

            {/* الإشعارات */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="bell" size={16} /> {t('الإشعارات')}</div>
              <div className="set-group__body">
                {([
                  ['reports', t('حالة البلاغات'), t('لما بلاغك يتقبل أو يتحل')],
                  ['points', t('النقاط'), t('لما تكسب أو تستبدل نقاط')],
                  ['family', t('نشاط العيلة'), t('طلبات الربط وآخر ظهور')],
                  ['emergency', t('تنبيهات الطوارئ'), t('تحذيرات الجهات الرسمية')],
                  ['support', t('ردود الدعم'), t('لما فريق الدعم يرد على تذكرة')],
                ] as const).map(([key, label, hint]) => (
                  <div className="set-row" key={key}>
                    <div className="set-row__text">
                      <span className="set-row__label">{label}</span>
                      <span className="set-row__hint">{hint}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={s.notifications[key]}
                      className={'toggle' + (s.notifications[key] ? ' is-on' : '')}
                      onClick={() => update({ notifications: { ...s.notifications, [key]: !s.notifications[key] } })}
                    >
                      <span />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* اللغة والمنطقة */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="globe" size={16} /> {t('اللغة والمنطقة')}</div>
              <div className="set-group__body">
                <div className="set-row set-row--stack">
                  <span className="set-row__label">{t('اللغة')}</span>
                  <div className="seg">
                    {LANGS.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        className={'seg__item' + (s.language === l.id ? ' is-active' : '')}
                        onClick={() => {
                          // اللغة بتتطبّق على الواجهة في نفس اللحظة وبتتحفظ في الحساب
                          setLangGlobal(l.id)
                          void update({ language: l.id })
                        }}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="set-row">
                  <span className="set-row__label">{t('المحافظة')}</span>
                  <select
                    className="set-select"
                    value={s.governorate}
                    onChange={(e) => update({ governorate: e.target.value })}
                  >
                    {(data?.governorates ?? []).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* إشعارات الجهاز */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="bell-ring" size={16} /> إشعارات الموبايل</div>
              <div className="set-group__body">
                <div className="set-row">
                  <div className="set-row__text">
                    <span className="set-row__label">إشعارات الجهاز</span>
                    <span className="set-row__hint">
                      {devicePerm === 'granted' ? 'مسموح — الإشعار بيظهر في شريط الموبايل'
                        : devicePerm === 'denied' ? 'مرفوض من إعدادات المتصفح'
                          : devicePerm === 'unsupported' ? 'المتصفح ده مش بيدعم الإشعارات'
                            : 'مش مفعّلة — محتاجة إذن منك'}
                    </span>
                  </div>
                  <span className={'chip ' + (devicePerm === 'granted' ? 'chip--resolved' : 'chip--soon')}>
                    {devicePerm === 'granted' ? 'شغالة' : 'مقفولة'}
                  </span>
                </div>
                {devicePerm !== 'granted' && devicePerm !== 'unsupported' && (
                  <div className="set-row">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      disabled={deviceBusy}
                      onClick={async () => {
                        setDeviceBusy(true)
                        const res = await askPermission()
                        setDevicePerm(res)
                        if (res === 'granted') {
                          const { publicKey } = await api.pushKey()
                          await subscribeToPush(publicKey)
                        }
                        setDeviceBusy(false)
                      }}
                    >
                      {deviceBusy ? 'بيتشغّل…' : 'شغّل إشعارات الجهاز'}
                    </button>
                  </div>
                )}
                <div className="set-row">
                  <div className="set-row__text">
                    <span className="set-row__label">جرّب الإشعارات</span>
                    <span className="set-row__hint">إشعار عادي، ومتوسط، ومهم — كل واحد بنغمة واهتزاز مختلف.</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={async () => {
                      for (const p of ['normal', 'medium', 'high'] as const) {
                        await showOnDevice({ id: 'test-' + p, title: 'لازم', body: 'إشعار تجريبي — ' + p, priority: p })
                        playChime(p)
                      }
                    }}
                  >
                    جرّب
                  </button>
                </div>
              </div>
            </section>

            {/* المظهر */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="eye" size={16} /> {t('المظهر')}</div>
              <div className="set-group__body">
                <div className="set-row set-row--stack">
                  <span className="set-row__label">{t('وضع الشاشة')}</span>
                  <div className="seg">
                    {([['light', t('نهاري')], ['dark', t('ليلي')], ['auto', t('زي الجهاز')]] as [ThemeMode, string][]).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={'seg__item' + (mode === id ? ' is-active' : '')}
                        onClick={() => setMode(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="set-row__hint">{t('الوضع الليلي بيغيّر ألوان التطبيق كلها، والاختيار بيتحفظ على الجهاز.')}</span>
                </div>
                <div className="set-row set-row--stack">
                  <span className="set-row__label">{t('اختصارات الكيبورد')}</span>
                  <span className="set-row__hint">{t('على الكمبيوتر: ? بيفتح الجدول، / بيفتح البحث، وG H بيرجعك للرئيسية.')}</span>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => window.dispatchEvent(new Event('lazem:shortcuts'))}
                  >{t('شوف كل الاختصارات')}</button>
                </div>
              </div>
            </section>

            {/* الخصوصية */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="lock" size={16} /> {t('الخصوصية')}</div>
              <div className="set-group__body">
                <div className="set-row set-row--stack">
                  <span className="set-row__label">{t('مين يشوف موقعي')}</span>
                  <div className="seg">
                    {([['family', t('العائلة فقط')], ['none', t('لا أحد')]] as const).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={'seg__item' + (s.privacy.location === id ? ' is-active' : '')}
                        onClick={() => update({ privacy: { ...s.privacy, location: id } })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="set-row__hint">{t('الموقع بيفضل جوه مصر ومحدش بيشوفه غير اللي تختاره.')}</span>
                </div>
                <div className="set-row">
                  <div className="set-row__text">
                    <span className="set-row__label">{t('اسمي يظهر في البلاغات')}</span>
                    <span className="set-row__hint">{t('لو مقفول، البلاغ بيوصل باسم «مواطن»')}</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={s.privacy.showNameInReports}
                    className={'toggle' + (s.privacy.showNameInReports ? ' is-on' : '')}
                    onClick={() => update({ privacy: { ...s.privacy, showNameInReports: !s.privacy.showNameInReports } })}
                  >
                    <span />
                  </button>
                </div>
              </div>
            </section>

            {/* التخزين */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="trash" size={16} /> {t('مساحة التخزين')}</div>
              <div className="set-group__body">
                <div className="set-row">
                  <div className="set-row__text">
                    <span className="set-row__label">{t('صور وبيانات مؤقتة')}</span>
                    <span className="set-row__hint">{formatBytes(cacheBytes)} محفوظة على الجهاز</span>
                  </div>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={clearCache}>{t('امسح')}</button>
                </div>
                {freed !== null && (
                  <p className="set-row__hint">اتمسح {formatBytes(freed)} من التخزين المؤقت.</p>
                )}
              </div>
            </section>

            {/* مفتاح الذكاء الاصطناعي — للموظف بس */}
            {data?.canEditAiKey && (
              <section className="set-group">
                <div className="set-group__head"><Icon name="sparkles" size={16} /> {t('التعرف على المعالم (الذكاء الاصطناعي)')}</div>
                <div className="set-group__body">
                  <div className="set-row">
                    <div className="set-row__text">
                      <span className="set-row__label">{t('حالة المفتاح')}</span>
                      <span className="set-row__hint">
                        {data.ai.configured
                          ? t('متسطب على السيرفر ({0})', { 0: data.ai.source === 'stored' ? t('محفوظ من هنا') : t('من متغيرات البيئة') })
                          : t('مش متسطب — التعرف بيستخدم مكتبة المعالم المختارة')}
                      </span>
                    </div>
                    <span className={'chip ' + (data.ai.configured ? 'chip--resolved' : 'chip--soon')}>
                      {data.ai.configured ? t('شغال') : t('مقفول')}
                    </span>
                  </div>
                  <div className="set-row set-row--stack">
                    <span className="set-row__label">{t('مفتاح Gemini أو OpenAI')}</span>
                    <div className="field__box">
                      <Icon name="lock" size={17} className="field__icon" />
                      <input
                        type="password"
                        dir="ltr"
                        placeholder={t('الصق المفتاح هنا مرة واحدة')}
                        value={aiKey}
                        onChange={(e) => setAiKey(e.target.value)}
                        autoComplete="off"
                      />
                    </div>
                    <span className="set-row__hint">{t('المفتاح بيتحفظ على السيرفر ومش بيرجع للفرونت تاني — الشاشة بتعرف بس إنه متسطب ولا لأ.')}</span>
                    <div className="sheet-actions">
                      <button
                        type="button"
                        className="btn btn--primary"
                        disabled={aiBusy || aiKey.trim().length < 20}
                        onClick={() => saveAiKey(aiKey.trim())}
                      >
                        {aiBusy ? t('بيتحفظ…') : t('احفظ المفتاح')}
                      </button>
                      {data.ai.source === 'stored' && (
                        <button type="button" className="btn btn--ghost" disabled={aiBusy} onClick={() => saveAiKey(null)}>{t('امسح المفتاح')}</button>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* الأجهزة + عن التطبيق */}
            <section className="set-group">
              <div className="set-group__head"><Icon name="info" size={16} /> {t('عن التطبيق')}</div>
              <div className="set-group__body">
                <button type="button" className="set-row set-row--btn" onClick={() => navigate('/account/security')}>
                  <div className="set-row__text">
                    <span className="set-row__label">{t('أمان الحساب')}</span>
                    <span className="set-row__hint">{t('تنزيل بياناتي، المصادقة الثنائية، حذف الحساب')}</span>
                  </div>
                  <Icon name="chevron-left" size={18} />
                </button>
                <button type="button" className="set-row set-row--btn" onClick={() => navigate('/updates')}>
                  <div className="set-row__text">
                    <span className="set-row__label">{t('تحديثات الموقع')}</span>
                    <span className="set-row__hint">{t('سجل التغييرات في التطبيق')}</span>
                  </div>
                  <Icon name="chevron-left" size={18} />
                </button>
                <button type="button" className="set-row set-row--btn" onClick={() => navigate('/settings/devices')}>
                  <div className="set-row__text">
                    <span className="set-row__label">{t('أجهزتي')}</span>
                    <span className="set-row__hint">{t('الأجهزة اللي داخلة على حسابك')}</span>
                  </div>
                  <Icon name="chevron-left" size={18} />
                </button>
                <button type="button" className="set-row set-row--btn" onClick={() => navigate('/verify')}>
                  <div className="set-row__text">
                    <span className="set-row__label">{t('تأكيد رقم الموبايل')}</span>
                    <span className="set-row__hint">
                      {user?.verified ? t('رقمك متأكد — استبدال النقاط مفعّل') : t('مطلوب قبل استبدال النقاط')}
                    </span>
                  </div>
                  <span className={'chip ' + (user?.verified ? 'chip--resolved' : 'chip--review')}>
                    {user?.verified ? t('متأكد') : t('مش متأكد')}
                  </span>
                </button>
                <button type="button" className="set-row set-row--btn" onClick={() => navigate('/profile')}>
                  <div className="set-row__text">
                    <span className="set-row__label">{t('ملفي الشخصي')}</span>
                    <span className="set-row__hint">{t('الصورة والنبذة وبيانات الحساب')}</span>
                  </div>
                  <Icon name="chevron-left" size={18} />
                </button>
                <div className="set-row">
                  <span className="set-row__label">{t('الإصدار')}</span>
                  <span className="set-row__value" dir="ltr">{data?.version}</span>
                </div>
                <div className="set-row">
                  <span className="set-row__label">{t('المبادرة')}</span>
                  <span className="set-row__value">{data?.about}</span>
                </div>
                <button type="button" className="set-row set-row--btn" onClick={() => navigate('/privacy')}>
                  <div className="set-row__text">
                    <span className="set-row__label">{t('سياسة الخصوصية')}</span>
                    <span className="set-row__hint">{t('إيه اللي بنجمعه عنك ومين بيشوفه')}</span>
                  </div>
                  <Icon name="chevron-left" size={18} />
                </button>
                <button type="button" className="set-row set-row--btn" onClick={() => navigate('/terms')}>
                  <div className="set-row__text">
                    <span className="set-row__label">{t('الشروط والأحكام')}</span>
                    <span className="set-row__hint">{t('شروط استخدام التطبيق')}</span>
                  </div>
                  <Icon name="chevron-left" size={18} />
                </button>
              </div>
            </section>
          </>
        )}

        {!data && !error && <p className="empty">{t('بنحمّل الإعدادات…')}</p>}
      </main>

      <BottomNav />
    </div>
  )
}
