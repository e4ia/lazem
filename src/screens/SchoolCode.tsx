// كود الطالب / المعلم: المواطن بيدخل الكود، ويشوف المدرسة والمستوى وإعلانات المدرسة.
// الرد مقصود إنه محدود: مفيش أسماء ولا درجات ولا أرقام قومية — إلا لو الكود بتاع صاحب الحساب.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type SchoolLookup } from '../api'
import { formatDate } from '../store'
import { t } from '../i18n'

const KIND_LABEL: Record<SchoolLookup['kind'], string> = { student: 'طالب', teacher: 'معلم' }

export function SchoolCodeScreen() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [result, setResult] = useState<SchoolLookup | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function search(e: React.FormEvent) {
    e.preventDefault()
    const clean = code.trim().toUpperCase()
    if (!clean) return setError(t('اكتب الكود الأول.'))
    setBusy(true)
    setError('')
    setResult(null)
    try {
      setResult(await api.schoolLookup(clean))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('حصل خطأ، جرّب تاني'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('كود الطالب / المعلم')} subtitle={t('المدرسة والمستوى والإعلانات')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        <p className="tour-note">
          <Icon name="id" size={14} />
          {t('اكتب الكود اللي على كارت المدرسة (مثال: ST-GZ-2207 للطالب أو T-GZ-1409 للمعلم). الكود بيعرض المدرسة والمستوى وإعلانات المدرسة بس.')}
        </p>

        <form onSubmit={search}>
          <label className="field">
            <span className="field__label">{t('كود الطالب أو المعلم')}</span>
            <div className={'field__box' + (error ? ' has-error' : '')}>
              <Icon name="id" size={19} className="field__icon" />
              <input
                dir="ltr"
                inputMode="text"
                autoCapitalize="characters"
                placeholder="ST-GZ-2207"
                maxLength={16}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase())}
              />
            </div>
            {error && <span className="field__error">{error}</span>}
          </label>
          <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
            {busy ? <Icon name="loader" size={20} className="spin" /> : <><Icon name="search" size={18} /> {t('اعرض البيانات')}</>}
          </button>
        </form>

        {result && (
          <>
            <section className="section">
              <div className="section__head">
                <h2>{t('بيانات الكود')}</h2>
                <span className="chip chip--processing">{t(KIND_LABEL[result.kind])}</span>
              </div>
              <div className="kv">
                <div className="kv__row"><span>{t('الكود')}</span><strong dir="ltr">{result.code}</strong></div>
                {result.mine && result.holder && <div className="kv__row"><span>{t('صاحب الحساب')}</span><strong>{result.holder}</strong></div>}
                <div className="kv__row"><span>{t('المدرسة')}</span><strong>{result.school.name || '—'}</strong></div>
                <div className="kv__row"><span>{t('كود المدرسة')}</span><strong dir="ltr">{result.school.code || '—'}</strong></div>
                <div className="kv__row"><span>{t('المرحلة')}</span><strong>{result.school.stage || '—'}</strong></div>
                <div className="kv__row"><span>{t('المستوى')}</span><strong>{result.level.label}</strong></div>
                {result.level.className && <div className="kv__row"><span>{t('الفصل')}</span><strong>{result.level.className}</strong></div>}
                {result.school.governorate && <div className="kv__row"><span>{t('المحافظة')}</span><strong>{t(result.school.governorate)}</strong></div>}
              </div>
              {!result.mine && (
                <p className="prototype-notice">
                  <Icon name="shield-check" size={17} />
                  {t('الكود ده مش على حسابك، فبنعرض المدرسة والمستوى والإعلانات بس — مفيش اسم ولا درجات.')}
                </p>
              )}
            </section>

            <section className="section">
              <div className="section__head">
                <h2>{t('إعلانات المدرسة')}</h2>
                <span className="count-pill">{result.notices.length}</span>
              </div>
              <div className="list">
                {result.notices.map((notice) => (
                  <article className="row" key={notice.id}>
                    <span className="row__icon"><Icon name="bell" size={19} /></span>
                    <span className="row__text">
                      <span className="row__title">{notice.title}</span>
                      <span className="row__meta">{notice.body}</span>
                      <span className="row__meta">{formatDate(notice.at)}</span>
                    </span>
                  </article>
                ))}
                {result.notices.length === 0 && <p className="empty">{t('مفيش إعلانات من المدرسة دلوقتي.')}</p>}
              </div>
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  )
}
