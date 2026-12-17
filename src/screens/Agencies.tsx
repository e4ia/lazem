import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AGENCIES, AGENCY_CATEGORIES, HOTLINES, callable, getAgency, sectorLabel, type Hotline } from '../agencies'
import { api } from '../api'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { t } from '../i18n'

export function useAgencyReporting() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  useEffect(() => {
    let current = true
    api.authOptions().then(({ demo }) => { if (current) setEnabled(demo) }).catch(() => { if (current) setEnabled(false) })
    return () => { current = false }
  }, [])
  return enabled
}

function searchKey(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/ـ/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16))
}
const categoryIcon = (category: string) => category === 'طوارئ' ? 'alert' : category === 'شكاوى' ? 'file' : 'info'
const normaliseQuery = (text: string) => searchKey(text).trim().split(/\s+/).filter(Boolean)

function HotlineCard({ line, showAgency }: { line: Hotline; showAgency?: boolean }) {
  const active = callable(line)
  const number = <bdi dir="ltr" className="agency-number">{line.number}</bdi>
  return (
    <article className="agency-line" data-service-id={line.service_id}>
      <div className="agency-line__top">
        <div className="agency-line__title">
          <h3>{line.service_ar}</h3>
          {showAgency && <Link className="agency-text-link" to={`/agencies/${line.agencyId}`}><span>{line.agency_ar}</span><Icon name="chevron-left" size={13} /></Link>}
        </div>
        {active && !showAgency ? <a className="agency-call" href={`tel:${line.number}`} aria-label={`${t('اتصال')}: ${line.service_ar} ${line.number}`}><Icon name="phone" size={17} /> {number}</a> : number}
      </div>
      <p>{line.purpose_ar}</p>
      <div className="agency-line__foot">
        {!active ? <span className="agency-tag agency-tag--review"><Icon name="clock" size={13} /> {t('تحت المراجعة')}</span>
          : line.app_status === 'published_with_scope' ? <span className="agency-tag">{t('نطاق محدد')}</span> : null}
        <a className="agency-source" href={line.source_url} target="_blank" rel="noopener noreferrer"><Icon name="globe" size={14} /> {t('المصدر الرسمي')}</a>
      </div>
      {line.note_ar && <p className="agency-line__note">{line.note_ar}</p>}
    </article>
  )
}

export function AgenciesDirectory() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const activeCategory = params.get('category') ?? ''
  const tokens = normaliseQuery(query)
  const lines = HOTLINES.filter((line) => {
    if (activeCategory && AGENCY_CATEGORIES.some((label) => label === activeCategory) && line.category !== activeCategory) return false
    const words = searchKey(`${line.service_ar} ${line.agency_ar} ${line.number} ${line.purpose_ar}`)
    return tokens.every((token) => words.includes(token))
  })
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next, { replace: true })
  }
  return (
    <div className="screen">
      <ScreenHeader title={t('دليل الجهات')} subtitle={t('أرقام الجهات والخدمات في مصر')} onBack={() => navigate('/home')} />
      <main className="screen__body agency-screen">
        <section className="agency-directory-intro">
          <p>{t('اختار جهة عشان تشوف أرقامها أو تعمل بلاغ من لوحتها.')}</p>
          <label className="search agency-search"><Icon name="search" size={19} /><input type="search" maxLength={120} value={query} onChange={(e) => update('q', e.target.value)} placeholder={t('ابحث بالجهة أو الخدمة أو الرقم')} aria-label={t('ابحث بالجهة أو الخدمة أو الرقم')} /></label>
          <div className="chips-row" aria-label={t('التصنيف')}>
            {['', ...AGENCY_CATEGORIES].map((category) => <button type="button" className={'chip chip--filter' + (category === activeCategory ? ' is-active' : '')} key={category} aria-pressed={category === activeCategory} onClick={() => update('category', category)}>{t(category || 'الكل')}</button>)}
          </div>
        </section>
        {!lines.length && <div className="empty-state"><span className="empty-state__icon"><Icon name="search" size={25} /></span><p>{t('مفيش نتائج مطابقة.')}</p></div>}
        {AGENCY_CATEGORIES.map((category) => {
          const group = lines.filter((line) => line.category === category)
          return group.length > 0 && <section className="agency-group" key={category} aria-label={t(category)}>
            <h2><span><Icon name={categoryIcon(category)} size={18} /> {t(category)}</span><bdi>{group.length}</bdi></h2>
            {group.map((line) => <HotlineCard key={line.rowId} line={line} showAgency />)}
          </section>
        })}
      </main>
    </div>
  )
}

export function AgencyDashboard() {
  const navigate = useNavigate()
  const { agencyId } = useParams()
  const agency = getAgency(agencyId)
  const reporting = useAgencyReporting()
  if (!agency) return <div className="screen"><ScreenHeader title={t('الجهة مش موجودة في الدليل.')} onBack={() => navigate('/agencies')} /><main className="screen__body"><Link className="btn btn--primary" to="/agencies">{t('دليل الجهات')}</Link></main></div>
  const related = AGENCIES.filter((item) => item.name.startsWith(`${agency.name}، `))
  return (
    <div className="screen">
      <ScreenHeader title={t('لوحة الجهة')} subtitle={t('دليل الجهات')} onBack={() => navigate('/agencies')} />
      <main className="screen__body agency-screen">
        <section className="agency-hero">
          <span className="agency-hero__icon"><Icon name="landmark" size={25} /></span>
          <div><span className="agency-hero__eyebrow">{t('القطاع داخل التطبيق')}: {t(sectorLabel(agency.sector))}</span><h2 dir="auto">{agency.name}</h2></div>
          <p>{agency.numbers[0]?.purpose_ar}</p>
        </section>
        <div className="agency-report-action">
          {reporting && <Link className="btn btn--primary btn--block" to={`/report?agency=${agency.id}`}><Icon name="file" size={20} /> {t('بلاغ للجهة دي')}</Link>}
          <p className="prototype-notice"><Icon name="shield-check" size={17} /> {t('البلاغ بيروح لطابور الجهة داخل النسخة التجريبية بس. مش بيتبعت للحكومة أو للكول سنتر.')}</p>
          {reporting === false && <p className="agency-muted">{t('البلاغات للجهات متاحة في النسخة التجريبية فقط.')}</p>}
        </div>
        {agency.numbers.some((line) => line.category === 'طوارئ' && callable(line)) && <p className="agency-urgent"><Icon name="alert" size={17} /> {t('لو فيه خطر فوري، اتصل بالطوارئ. ما تستناش رد على البلاغ.')}</p>}
        <section className="agency-group" aria-label={t('أرقام الجهة')}>
          <h2><span><Icon name="phone" size={18} /> {t('أرقام الجهة')}</span><bdi>{agency.numbers.length}</bdi></h2>
          {agency.numbers.map((line) => <HotlineCard key={line.rowId} line={line} />)}
        </section>
        {related.length > 0 && <section className="agency-group" aria-label={t('جهات تابعة')}>
          <h2><span><Icon name="building" size={18} /> {t('جهات تابعة')}</span></h2>
          {related.map((item) => <Link key={item.id} className="agency-related" to={`/agencies/${item.id}`}><span>{item.name.slice(agency.name.length + 2)}</span><Icon name="chevron-left" size={16} /></Link>)}
        </section>}
      </main>
    </div>
  )
}
