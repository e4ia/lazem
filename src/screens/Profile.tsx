// الملف الشخصي: صورة (مرفوعة أو من الصور الجاهزة)، نبذة قصيرة، وبيانات الحساب.
// كل تعديل بيروح للسيرفر ويتحفظ في db.json، فالصورة والنبذة بيفضلوا بعد إعادة التشغيل.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type ProfileData } from '../api'
import { formatDate, useApp } from '../store'
import { t } from '../i18n'

const ROLE_LABEL: Record<string, string> = {
  citizen: t('مواطن'), staff: t('موظف حكومي'), police: t('شرطي'), teacher: t('مدرس'), student: t('طالب'), tourist: t('سائح'),
}
const SECTOR_LABEL: Record<string, string> = {
  local: t('التنمية المحلية'), health: t('الصحة'), education: t('التربية والتعليم'),
  police: t('الداخلية'), transport: t('النقل'), supply: t('التموين'), culture: t('الثقافة'), awqaf: t('الأوقاف'),
}

// الرقم القومي مقنّع: أول ٤ وآخر رقمين بس
function maskId(id: string) {
  if (!id || id.length < 8) return '—'
  return id.slice(0, 4) + '••••••••' + id.slice(-2)
}

// بنصغّر الصورة المرفوعة لمربع ٢٥٦×٢٥٦ عشان الحجم يفضل صغير
async function fileToAvatar(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = reject
    el.src = dataUrl
  })
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  const min = Math.min(img.width, img.height)
  ctx.drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, size, size)
  return canvas.toDataURL('image/jpeg', 0.85)
}

export function ProfileScreen() {
  const navigate = useNavigate()
  const { refresh } = useApp()
  const [data, setData] = useState<ProfileData | null>(null)
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [picker, setPicker] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    api.profile()
      .then((res) => {
        setData(res)
        setBio(res.user.bio ?? '')
        setAvatar(res.user.avatar ?? null)
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  const user = data?.user
  const bioMax = data?.bioMax ?? 160
  const bioLen = [...bio].length
  const dirty = !!user && (bio.trim() !== (user.bio ?? '') || (avatar ?? null) !== (user.avatar ?? null))

  async function save() {
    setSaving(true)
    setError('')
    try {
      const res = await api.saveProfile({ bio, avatar })
      setData((prev) => (prev ? { ...prev, user: res.user } : prev))
      await refresh() // الاسم والصورة يتحدّثوا في باقي الشاشات
      setSaved(true)
      setTimeout(() => setSaved(false), 2600)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function pickFile(file: File | undefined) {
    if (!file) return
    try {
      const next = await fileToAvatar(file)
      setAvatar(next)
      setPicker(false)
    } catch {
      setError(t('مش قادرين نقرا الصورة دي، جرّب صورة تانية.'))
    }
  }

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('ملفي')} subtitle={t('صورتك ونبذتك وبيانات حسابك')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}

        <section className="profile-hero">
          <div className="profile-hero__avatar">
            {avatar ? <img src={avatar} alt="" /> : <span>{user?.name?.slice(0, 1) ?? t('م')}</span>}
          </div>
          <div className="profile-hero__text">
            <h2>{user?.name ?? '…'}</h2>
            <p className="handle" dir="ltr">@{user?.username ?? ''}</p>
            <div className="chips-row">
              <span className="chip chip--soon">{ROLE_LABEL[user?.role ?? 'citizen'] ?? t('مواطن')}</span>
              {user?.sector && <span className="chip chip--soon">{SECTOR_LABEL[user.sector] ?? user.sector}</span>}
              {user?.isGuardian && <span className="chip chip--soon">{t('ولي أمر')}</span>}
            </div>
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPicker((v) => !v)}>
            <Icon name="camera" size={16} />{t('تغيير الصورة')}</button>
        </section>

        {picker && (
          <section className="card card--pad">
            <div className="section__head"><h2>{t('اختار صورة')}</h2></div>
            <div className="avatar-grid">
              {(data?.avatars ?? []).map((src) => (
                <button
                  key={src}
                  type="button"
                  className={'avatar-opt' + (avatar === src ? ' is-active' : '')}
                  onClick={() => { setAvatar(src); setPicker(false) }}
                  aria-label={t('صورة جاهزة')}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
            <button type="button" className="btn btn--ghost btn--block" onClick={() => fileRef.current?.click()}>
              <Icon name="image" size={17} />{t('ارفع صورة من جهازك')}</button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </section>
        )}

        <section className="card card--pad">
          <div className="section__head">
            <h2>{t('نبذة عنك')}</h2>
            <span className={'bio-counter' + (bioLen > bioMax ? ' is-over' : '')}>{bioLen}/{bioMax}</span>
          </div>
          <textarea
            className="bio-field"
            value={bio}
            maxLength={bioMax}
            rows={3}
            placeholder={t('اكتب سطرين عنك…')}
            onChange={(e) => setBio(e.target.value)}
          />
          <p className="sheet__note">{t('بتظهر لناس عيلتك بس، ومش بتظهر في البلاغات.')}</p>

          {saved && (
            <p className="alert alert--ok">
              <Icon name="check-circle" size={16} />{t('تم حفظ التغييرات')}</p>
          )}

          <button type="button" className="btn btn--primary btn--block" disabled={!dirty || saving} onClick={save}>
            {saving ? t('بيتحفظ…') : t('حفظ التغييرات')}
          </button>
        </section>

        <section className="section">
          <div className="section__head"><h2>{t('بيانات الحساب')}</h2></div>
          <div className="kv">
            <div className="kv__row"><span>{user?.countryCode ? 'بلد إصدار الهوية' : t('الرقم القومي')}</span><strong dir="ltr">{user?.countryCode || maskId(user?.nationalId ?? '')}</strong></div>
            <div className="kv__row"><span>{t('اسم المستخدم')}</span><strong dir="ltr">@{user?.username ?? ''}</strong></div>
            <div className="kv__row"><span>{t('الموبايل')}</span><strong dir="ltr">{user?.phone ?? ''}</strong></div>
            <div className="kv__row"><span>{t('الدور')}</span><strong>{ROLE_LABEL[user?.role ?? 'citizen'] ?? t('مواطن')}</strong></div>
            <div className="kv__row"><span>{t('المحافظة')}</span><strong>{user?.governorate ? t(user.governorate) : '—'}</strong></div>
            <div className="kv__row"><span>{t('تاريخ الانضمام')}</span><strong>{user?.createdAt ? formatDate(user.createdAt) : '—'}</strong></div>
          </div>
        </section>

        <button type="button" className="row" onClick={() => navigate('/family')}>
          <span className="row__icon"><Icon name="hands" size={19} /></span>
          <span className="row__text">
            <span className="row__title">{t('عيلتي')}</span>
            <span className="row__meta">{t('اربط عيلتك، شوف مكانهم، وتابع درجات أولادك')}</span>
          </span>
          <Icon name="chevron-left" size={18} />
        </button>
      </main>

      <BottomNav />
    </div>
  )
}
