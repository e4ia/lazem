// عيلتي: ربط أفراد العيلة بكود أو رقم موبايل، خريطة مكانهم، وكشف درجات الأولاد لولي الأمر.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { MapView } from '../components/MapView'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type FamilyChild, type FamilyData, type FamilyMember } from '../api'
import { formatDate, timeAgo } from '../store'
import { t } from '../i18n'

const STATUS_LABEL: Record<string, string> = { accepted: 'مقبول', pending: 'في انتظار الموافقة' }

export function FamilyScreen() {
  const navigate = useNavigate()
  const [data, setData] = useState<FamilyData | null>(null)
  const [error, setError] = useState('')
  const [sheet, setSheet] = useState<FamilyMember | null>(null)
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState('')
  const [copied, setCopied] = useState(false)

  const load = () => api.family().then(setData).catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  function flash(message: string) {
    setToast(message)
    setTimeout(() => setToast(''), 2600)
  }

  async function respond(member: FamilyMember, action: 'accept' | 'decline') {
    try {
      const res = await api.respondFamily(member.id, action)
      setSheet(null)
      flash(res.message)
      load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function remove(member: FamilyMember) {
    try {
      await api.removeFamily(member.id)
      setSheet(null)
      flash(t('اتشال من عيلتك.'))
      load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const accepted = (data?.members ?? []).filter((m) => m.status === 'accepted')
  const pending = (data?.members ?? []).filter((m) => m.status === 'pending')

  const markers = data
    ? [
        { id: 'me', lat: data.me.lat, lng: data.me.lng, title: data.me.name, sub: t('موقعك · {0}', { 0: data.me.area }), kind: 'user' as const },
        ...accepted.filter((m) => m.lat !== null && m.lng !== null).map((m) => ({
          id: m.id, lat: m.lat as number, lng: m.lng as number,
          title: `${m.name} · ${m.relation}`,
          sub: m.lastSeenAt ? t('{0} · آخر ظهور {1}', { 0: m.area, 1: timeAgo(m.lastSeenAt) }) : m.area,
          glyph: 'user',
        })),
      ]
    : []

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('عيلتي')} subtitle={t('مكان عيلتك في إيدك')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {toast && <p className="alert alert--ok"><Icon name="check-circle" size={16} /> {toast}</p>}

        {data && (
          <>
            <MapView
              center={{ lat: data.me.lat, lng: data.me.lng }}
              zoom={12}
              height={210}
              fitToMarkers
              caption={t('عيلتك على الخريطة')}
              markers={markers}
            />

            <section className="family-code">
              <div>
                <span className="family-code__label">{t('كود عيلتك')}</span>
                <strong dir="ltr">{data.me.familyCode}</strong>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  navigator.clipboard?.writeText(data.me.familyCode || '')
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1800)
                }}
              >
                {copied ? t('اتنسخ') : t('نسخ الكود')}
              </button>
            </section>

            {pending.length > 0 && (
              <section className="section">
                <div className="section__head"><h2>{t('طلبات ربط')}</h2><span className="count-pill">{pending.length}</span></div>
                <div className="list">
                  {pending.map((m) => (
                    <button key={m.id} type="button" className="row" onClick={() => setSheet(m)}>
                      <span className="member-avatar">
                        {m.avatar ? <img src={m.avatar} alt="" /> : <Icon name="user" size={18} />}
                      </span>
                      <span className="row__text">
                        <span className="row__title">{m.name}</span>
                        <span className="row__meta">
                          {m.relation} · {m.requestedBy === 'them' ? t('بيطلب يتربط بعيلتك') : t('طلبك مستني موافقته')}
                        </span>
                      </span>
                      <span className="chip chip--review">{t(STATUS_LABEL.pending)}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="section">
              <div className="section__head">
                <h2>{t('أفراد العيلة')}<span className="count-pill">{accepted.length}</span></h2>
                <button type="button" className="link-btn" onClick={() => setAdding(true)}>
                  <Icon name="plus" size={15} />{t('ضيف عضو')}</button>
              </div>
              <div className="list">
                {accepted.map((m) => (
                  <button key={m.id} type="button" className="row" onClick={() => setSheet(m)}>
                    <span className="member-avatar">
                      {m.avatar ? <img src={m.avatar} alt="" /> : <Icon name="user" size={18} />}
                    </span>
                    <span className="row__text">
                      <span className="row__title">{m.name} <small className="member-rel">{m.relation}</small></span>
                      <span className="row__meta">
                        {m.area}{m.lastSeenAt ? t(' · آخر ظهور {0}', { 0: timeAgo(m.lastSeenAt) }) : ''}
                      </span>
                    </span>
                    <Icon name="chevron-left" size={18} />
                  </button>
                ))}
                {accepted.length === 0 && (
                  <p className="empty">{t('لسه مفيش حد في عيلتك. اضغط «ضيف عضو» وابعتلهم كود العيلة.')}</p>
                )}
              </div>
            </section>

            {data.me.isGuardian && data.children.length > 0 && (
              <section className="section">
                <div className="section__head"><h2>{t('درجات الأولاد')}</h2><span className="section__hint">{t('من المدرسة')}</span></div>
                {data.children.map((child) => <GradesCard key={child.memberId} child={child} />)}
              </section>
            )}
          </>
        )}

        {!data && !error && <p className="empty">{t('بنحمّل عيلتك…')}</p>}
      </main>

      {sheet && (
        <MemberSheet
          member={sheet}
          onClose={() => setSheet(null)}
          onRespond={respond}
          onRemove={remove}
        />
      )}

      {adding && data && (
        <AddSheet
          relations={data.relations}
          onClose={() => setAdding(false)}
          onDone={(message) => { setAdding(false); flash(message); load() }}
        />
      )}

      <BottomNav />
    </div>
  )
}

// ---------- شيت العضو ----------

function MemberSheet({
  member, onClose, onRespond, onRemove,
}: {
  member: FamilyMember
  onClose: () => void
  onRespond: (m: FamilyMember, action: 'accept' | 'decline') => void
  onRemove: (m: FamilyMember) => void
}) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet__head">
          <h3>{t('بيانات العضو')}</h3>
          <button type="button" className="icon-btn icon-btn--light" onClick={onClose} aria-label={t('إغلاق')}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="sheet__body">
          <div className="member-head">
            <span className="member-avatar member-avatar--lg">
              {member.avatar ? <img src={member.avatar} alt="" /> : <Icon name="user" size={26} />}
            </span>
            <div>
              <h4>{member.name}</h4>
              <p>{member.relation} · <span dir="ltr">{member.phone}</span></p>
            </div>
            <span className={'chip ' + (member.status === 'accepted' ? 'chip--resolved' : 'chip--review')}>
              {t(STATUS_LABEL[member.status])}
            </span>
          </div>

          {member.status === 'accepted' ? (
            <div className="kv">
              <div className="kv__row"><span>{t('آخر مكان')}</span><strong>{member.area || '—'}</strong></div>
              <div className="kv__row"><span>{t('آخر ظهور')}</span><strong>{member.lastSeenAt ? timeAgo(member.lastSeenAt) : '—'}</strong></div>
            </div>
          ) : (
            <p className="sheet__note">{t('رقم الموبايل ومكانه بيظهروا بعد ما يوافق على الربط.')}</p>
          )}

          {member.status === 'accepted' ? (
            <div className="sheet-actions">
              <a className="btn btn--primary" href={`tel:${member.phone}`}>
                <Icon name="phone" size={17} />{t('اتصال')}</a>
              <a className="btn btn--ghost" href={`sms:${member.phone}`}>
                <Icon name="send" size={17} />{t('رسالة')}</a>
            </div>
          ) : member.requestedBy === 'them' ? (
            <div className="sheet-actions">
              <button type="button" className="btn btn--primary" onClick={() => onRespond(member, 'accept')}>
                <Icon name="check" size={17} />{t('اقبل الطلب')}</button>
              <button type="button" className="btn btn--ghost" onClick={() => onRespond(member, 'decline')}>{t('رفض')}</button>
            </div>
          ) : (
            <p className="sheet__note">
              بعتنا طلب ربط لـ {member.name}. لما يوافق من حسابه هتلاقيه على الخريطة.
            </p>
          )}

          <button type="button" className="link-btn link-btn--danger" onClick={() => onRemove(member)}>
            {member.status === 'pending' ? t('إلغاء الطلب') : t('شيله من عيلتي')}
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------- شيت الإضافة ----------

function AddSheet({
  relations, onClose, onDone,
}: {
  relations: string[]
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [method, setMethod] = useState<'code' | 'phone'>('code')
  const [relation, setRelation] = useState(relations[0] ?? t('أب'))
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    setBusy(true)
    setError('')
    try {
      const res = await api.linkFamily({ method, value, relation })
      onDone(res.message)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet__head">
          <h3>{t('ضيف عضو للعيلة')}</h3>
          <button type="button" className="icon-btn icon-btn--light" onClick={onClose} aria-label={t('إغلاق')}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="sheet__body">
          <div className="chips-row">
            <button type="button" className={'chip chip--filter' + (method === 'code' ? ' is-active' : '')} onClick={() => setMethod('code')}>{t('بكود العيلة')}</button>
            <button type="button" className={'chip chip--filter' + (method === 'phone' ? ' is-active' : '')} onClick={() => setMethod('phone')}>{t('برقم الموبايل')}</button>
          </div>

          <div>
            <span className="field__label">{t('صلة القرابة')}</span>
            <div className="chips-row chips-row--wrap">
              {relations.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={'chip chip--pick' + (relation === r ? ' is-active' : '')}
                  onClick={() => setRelation(r)}
                >
                  {t(r)}
                </button>
              ))}
            </div>
          </div>

          <label className="field">
            <span className="field__label">{method === 'code' ? t('كود العيلة') : t('رقم الموبايل')}</span>
            <div className="field__box">
              <Icon name={method === 'code' ? 'id' : 'phone'} size={18} className="field__icon" />
              <input
                dir={method === 'phone' ? 'ltr' : 'ltr'}
                inputMode={method === 'phone' ? 'numeric' : 'text'}
                placeholder={method === 'code' ? 'MH-4271' : '01xxxxxxxxx'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </div>
          </label>

          <p className="sheet__note">
            {method === 'code'
              ? t('الكود بيتقبل على طول لأن صاحبه اللي باعتهولك. هتلاقيه في ملفه الشخصي.')
              : t('الرقم بيبعت طلب، والعضو لازم يوافق من حسابه قبل ما يظهر على الخريطة.')}
          </p>

          {error && <p className="alert alert--error">{error}</p>}

          <button type="button" className="btn btn--primary btn--block" disabled={busy || !value.trim()} onClick={submit}>
            {busy ? t('بيبعت…') : method === 'code' ? t('اربط العضو') : t('ابعت طلب ربط')}
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------- كشف الدرجات ----------

function GradesCard({ child }: { child: FamilyChild }) {
  const total = child.grades.reduce((sum, g) => sum + g.score, 0)
  const max = child.grades.reduce((sum, g) => sum + g.max, 0)
  const pct = max ? Math.round((total / max) * 100) : 0
  const fromMinistry = child.grades.some((g) => g.source === 'ministry')

  return (
    <article className="report-card">
      <header className="report-card__head">
        <div>
          <span className="report-card__kicker">{t('كشف درجات')}</span>
          <h3>{child.name}</h3>
          <p>{child.school} · {child.className}</p>
        </div>
        <span className="report-card__term">{child.term}</span>
      </header>

      <div className="report-card__total">
        <strong>{total}<small>/{max}</small></strong>
        <span>المجموع · {pct}%</span>
      </div>

      <div className="report-card__rows">
        {child.grades.map((g) => (
          <div className="grade-row" key={g.id}>
            <span className="grade-row__subject">
              {g.subject}
              <small>{g.teacher}</small>
            </span>
            <span className="grade-row__bar">
              <i style={{ width: Math.round((g.score / g.max) * 100) + '%' }} />
            </span>
            <span className="grade-row__score">{g.score}<small>/{g.max}</small></span>
            {g.source === 'ministry' && <em className="grade-row__src">{t('وزارة')}</em>}
          </div>
        ))}
      </div>

      <footer className="report-card__foot">
        <span className="report-card__stamp"><Icon name="shield-check" size={18} /></span>
        <div>
          <strong>{t('الدرجات معتمدة من المدرسة')}</strong>
          <small>
            {child.school}{child.endorsedAt ? ` · ${formatDate(child.endorsedAt)}` : ''}
          </small>
          {fromMinistry && <small>{t('ودرجة التربية الدينية معتمدة من وزارة التربية والتعليم.')}</small>}
        </div>
      </footer>
    </article>
  )
}
