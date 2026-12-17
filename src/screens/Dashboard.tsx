// لوحات الأدوار — كل دور ليه هيدر وزر أساسي وحالة فاضية بشكل مختلف.
// المسار: /dashboard/:role و /dashboard/staff/:staffId، والقديم /staff بيعمل redirect.

import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { api, type Assistance, type ClassRoom, type DashboardData, type Place, type PoliceReport, type Report } from '../api'
import { Icon } from '../components/Icon'
import { Wordmark, LogoBadge } from '../components/Logo'
import { SectorMark } from '../components/SectorMark'
import { MapView } from '../components/MapView'
import { SECTORS, STATUS_LABEL } from '../data'
import { formatNum, timeAgo, useApp } from '../store'

// أرقام الترتيب بالكلام — أوضح من #5 في جملة عربي
const ORDINAL = ['', 'الأول', 'التاني', 'التالت', 'الرابع', 'الخامس', 'السادس', 'السابع', 'التامن', 'التاسع', 'العاشر']
const ord = (n: number) => ORDINAL[n] ?? `المركز ${formatNum(n)}`
const movedWord = (n: number) => (n === 1 ? 'مركز واحد' : n === 2 ? 'مركزين' : `${formatNum(n)} مراكز`)

// أيقونة المكان على الخريطة حسب نوعه
const placeGlyph = (type: string) => {
  if (type.includes('متحف')) return 'landmark'
  if (type.includes('سوق')) return 'building'
  if (type.includes('قلعة')) return 'building'
  return 'pin'
}

export function DashboardScreen() {
  const { role: routeRole, staffId } = useParams()
  const { user } = useApp()
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const myRole = user?.role

  useEffect(() => {
    if (!user) return
    api.dashboard().then(setData).catch((e) => setError(e.message))
  }, [user])

  // الدور في المسار لازم يطابق دور المستخدم، إلا لو المسار /dashboard/staff/:staffId
  if (!user) return <Navigate to="/login" replace />
  if (myRole === 'citizen') return <Navigate to="/home" replace />
  if (routeRole && myRole && routeRole !== myRole) {
    return <Navigate to={`/dashboard/${myRole}`} replace />
  }
  if (staffId && routeRole === 'staff' && user.role !== 'staff') {
    return <Navigate to={`/dashboard/${myRole}`} replace />
  }

  async function act(kind: string, id?: string) {
    setBusy(id || kind)
    try {
      // تبديل لغة الزائر بيبعت اللغة الجديدة نفسها
      if (kind === 'language-toggle') {
        const next = (data?.language ?? 'ar') === 'ar' ? 'en' : 'ar'
        await api.dashboardAction({ kind: 'language', language: next })
      } else {
        await api.dashboardAction({ kind, id })
      }
      setData(await api.dashboard())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حصل خطأ')
    } finally {
      setBusy('')
    }
  }

  if (error) {
    return (
      <div className="screen screen--with-nav">
        <div className="screen__body">
          <div className="empty-state">
            <span className="empty-state__icon"><Icon name="info" size={26} /></span>
            <p>{error}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => navigate('/home')}>رجوع للرئيسية</button>
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    return <div className="screen"><div className="screen__body"><p className="empty">بنجهّز اللوحة…</p></div></div>
  }

  return (
    <div className={'screen dash dash--' + data.role}>
      {data.role === 'police' && <PoliceDashboard data={data} act={act} busy={busy} />}
      {data.role === 'staff' && <StaffDashboard data={data} />}
      {data.role === 'teacher' && <TeacherDashboard data={data} act={act} busy={busy} />}
      {data.role === 'student' && <StudentDashboard data={data} />}
      {data.role === 'tourist' && <TouristDashboard data={data} act={act} busy={busy} />}
    </div>
  )
}

// ---------- شرطي ----------
function PoliceDashboard({ data, act, busy }: { data: DashboardData; act: (k: string, id?: string) => void; busy: string }) {
  const reports = (data.reports ?? []) as PoliceReport[]
  const assistance = data.assistance ?? []
  const open = reports.filter((r) => r.status === 'open')

  return (
    <>
      <header className="dash-head dash-head--police">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="shield" size={22} variant="solid" /></span>
          <div className="dash-head__id">
            <strong>{data.name}</strong>
            <span>{data.rank} · {data.station}</span>
          </div>
          <Link to="/home" className="icon-btn icon-btn--glass" aria-label="الرئيسية"><Icon name="home" size={18} /></Link>
        </div>
        <div className="dash-stats dash-stats--4">
          <div><strong>{open.length}</strong><span>بلاغ أمني</span></div>
          <div><strong>{data.stats?.assistance ?? 0}</strong><span>طلب مساعدة</span></div>
          <div><strong>{data.stats?.alerts ?? 0}</strong><span>تنبيه طوارئ</span></div>
          <div><strong>{data.stats?.resolvedToday ?? 0}</strong><span>اتحل النهاردة</span></div>
        </div>
      </header>

      <main className="screen__body">
        <Link to="/report?sector=police" className="dash-primary dash-primary--police">
          <Icon name="plus" size={20} />
          <span>سجّل بلاغ أمني جديد</span>
        </Link>

        <section className="section">
          <div className="section__head"><h2>طلبات مساعدة المواطنين</h2><span className="section__hint">{assistance.filter((a) => a.status === 'pending').length} مستني</span></div>
          {assistance.length === 0 ? (
            <EmptyState icon="hands" title="مفيش طلبات مساعدة" text="أي طلب من مواطن في نطاق القسم هيظهر هنا على طول." />
          ) : (
            <div className="list">
              {assistance.map((a: Assistance) => (
                <div className="row row--static" key={a.id}>
                  <span className="row__icon"><Icon name="hands" size={18} /></span>
                  <span className="row__text">
                    <span className="row__title">{a.type}</span>
                    <span className="row__meta">{a.name} · {a.area} · {timeAgo(a.at)}</span>
                  </span>
                  {a.status === 'pending' ? (
                    <button type="button" className="btn btn--primary btn--sm" disabled={busy === a.id} onClick={() => act('approve-assistance', a.id)}>
                      {busy === a.id ? '…' : 'موافقة'}
                    </button>
                  ) : (
                    <span className="chip chip--resolved">اتوافق</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="section">
          <div className="section__head"><h2>بلاغات أمنية</h2><span className="section__hint">نطاق {data.station}</span></div>
          {reports.length === 0 ? (
            <EmptyState icon="shield" title="مفيش بلاغات أمنية" text="القسم هادي النهاردة — أي بلاغ جديد هيوصل هنا." />
          ) : (
            <div className="report-list">
              {reports.map((r) => (
                <article className="report-card" key={r.id}>
                  <div className="report-card__head">
                    <span className="report-card__icon"><Icon name="shield" size={18} /></span>
                    <span className="report-card__text">
                      <span className="report-card__title">{r.title}</span>
                      <span className="report-card__meta">{r.address} · {timeAgo(r.at)}</span>
                    </span>
                    <span className={'chip chip--' + (r.status === 'resolved' ? 'resolved' : 'review')}>
                      {r.status === 'resolved' ? 'اتقفل' : r.level}
                    </span>
                  </div>
                  {r.status === 'open' && (
                    <div className="report-card__foot">
                      <span><Icon name="pin" size={13} /> {r.area}</span>
                      <button type="button" className="link-more" disabled={busy === r.id} onClick={() => act('close-report', r.id)}>
                        {busy === r.id ? '…' : 'إقفال البلاغ'}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  )
}

// ---------- موظف ----------
function StaffDashboard({ data }: { data: DashboardData }) {
  const reports = (data.reports ?? []) as Report[]
  const sector = SECTORS.find((s) => s.id === data.sector)

  return (
    <>
      <header className="dash-head dash-head--staff">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="briefcase" size={20} /></span>
          <div className="dash-head__id">
            <strong>{data.name}</strong>
            <span>موظف حكومي · {sector?.name}</span>
          </div>
          <Link to="/home" className="icon-btn icon-btn--glass" aria-label="الرئيسية"><Icon name="home" size={18} /></Link>
        </div>
        <div className="dash-stats dash-stats--4">
          <div><strong>{data.stats?.review ?? 0}</strong><span>جديدة</span></div>
          <div><strong>{data.stats?.processing ?? 0}</strong><span>جاري العمل</span></div>
          <div><strong>{data.stats?.resolved ?? 0}</strong><span>اتحلت</span></div>
          <div><strong>{data.stats?.total ?? 0}</strong><span>الإجمالي</span></div>
        </div>
      </header>

      <main className="screen__body">
        <Link to="/staff" className="dash-primary dash-primary--staff">
          <Icon name="file" size={19} />
          <span>افتح طابور البلاغات كامل</span>
        </Link>
        {reports.length === 0 ? (
          <EmptyState icon="check" title="الطابور فاضي" text="مفيش بلاغات جديدة في قطاعك دلوقتي." />
        ) : (
          <section className="section">
            <div className="section__head"><h2>آخر البلاغات الواصلة</h2></div>
            <div className="report-list">
              {reports.slice(0, 3).map((r) => (
                <article className="report-card" key={r.id}>
                  <div className="report-card__head">
                    {sector && <SectorMark sector={sector} size={36} />}
                    <span className="report-card__text">
                      <span className="report-card__title">{r.title}</span>
                      <span className="report-card__meta">{r.code} · {timeAgo(r.createdAt)}</span>
                    </span>
                    <span className={'chip chip--' + r.status}>{STATUS_LABEL[r.status] ?? r.status}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  )
}

// ---------- مدرس ----------
function TeacherDashboard({ data, act, busy }: { data: DashboardData; act: (k: string, id?: string) => void; busy: string }) {
  const classes = data.classes ?? []
  const pending = classes.flatMap((c) => c.roster).filter((s) => s.pending > 0)

  return (
    <>
      <header className="dash-head dash-head--teacher">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="school" size={20} variant="solid" /></span>
          <div className="dash-head__id">
            <strong>{data.name}</strong>
            <span>{data.subject} · {data.school}</span>
          </div>
          <Link to="/home" className="icon-btn icon-btn--glass" aria-label="الرئيسية"><Icon name="home" size={18} /></Link>
        </div>
        <div className="dash-stats dash-stats--3">
          <div><strong>{data.stats?.classes ?? 0}</strong><span>فصول</span></div>
          <div><strong>{data.stats?.students ?? 0}</strong><span>طالب</span></div>
          <div><strong>{pending.length}</strong><span>مستني اعتماد</span></div>
        </div>
        {data.teacherCode && (
          <div className="school-code">
            <span>كود المدرس · {data.school}</span>
            <strong className="handle" dir="ltr">{data.teacherCode}</strong>
          </div>
        )}
      </header>

      <main className="screen__body">
        <div className="dash-primary dash-primary--teacher" role="note">
          <Icon name="trophy" size={19} />
          <span>اعتمد نقاط التفوق من كشف الفصل</span>
        </div>

        <section className="section">
          <div className="section__head"><h2>فصولي</h2><span className="section__hint">{classes.length} فصل</span></div>
          {classes.map((c: ClassRoom) => (
            <div className="class-card" key={c.id}>
              <div className="class-card__head">
                <strong>{c.name}</strong>
                <span>{c.students} طالب</span>
              </div>
              {c.roster.length === 0 ? (
                <p className="empty-inline">كشف الفصل لسه ما اترفعش.</p>
              ) : (
                <ul className="roster">
                  {c.roster.map((st) => (
                    <li key={st.id}>
                      <span className="roster__name">
                        {st.name}
                        {st.level && <span className="lvl-chip">{st.level}</span>}
                        <small>كود {st.code} · {formatNum(st.points)} نقطة</small>
                      </span>
                      {st.pending > 0 ? (
                        <button type="button" className="btn btn--soft btn--sm" disabled={busy === st.id} onClick={() => act('approve-points', st.id)}>
                          {busy === st.id ? '…' : `اعتمد +${st.pending}`}
                        </button>
                      ) : (
                        <span className="chip chip--resolved">معتمد</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {pending.length === 0 && <EmptyState icon="check" title="مفيش نقاط مستنية" text="كل نقاط طلابك معتمدة." />}
        </section>
      </main>
    </>
  )
}

// ---------- طالب ----------
function StudentDashboard({ data }: { data: DashboardData }) {
  const reports = (data.reports ?? []) as Report[]
  const [copied, setCopied] = useState(false)
  const week = data.week ?? []
  const top = Math.max(1, ...week.map((d) => d.points))
  const rank = data.stats?.rank ?? 0
  const prev = data.stats?.prevRank ?? rank
  const moved = prev - rank
  const dayName = (iso: string) =>
    new Date(iso).toLocaleDateString('ar-EG', { weekday: 'short' })

  return (
    <>
      <header className="dash-head dash-head--student">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="star" size={20} variant="solid" /></span>
          <div className="dash-head__id">
            <strong>{data.name}</strong>
            <span>{data.class} · {data.school}</span>
          </div>
          <Link to="/home" className="icon-btn icon-btn--glass" aria-label="الرئيسية"><Icon name="home" size={18} /></Link>
        </div>
        <div className="school-code">
          <span>كود الطالب</span>
          <strong className="handle" dir="ltr">{data.studentCode ?? data.schoolCode}</strong>
          <button
            type="button"
            className="btn btn--white btn--sm"
            onClick={() => {
              navigator.clipboard?.writeText(data.studentCode ?? data.schoolCode ?? '')
              setCopied(true)
              setTimeout(() => setCopied(false), 1800)
            }}
          >
            {copied ? 'اتنسخ' : 'نسخ'}
          </button>
        </div>
        <div className="school-code school-code--muted">
          <span>المدرسة · {data.school}</span>
          <strong className="handle" dir="ltr">{data.schoolCode}</strong>
        </div>
      </header>

      <main className="screen__body">
        {data.level && (
          <section className="level-card">
            <div className="level-card__head">
              <span>مستواي</span>
              <strong>{data.level.name}</strong>
            </div>
            <div className="level-steps">
              {data.level.steps.map((name, i) => (
                <span
                  key={name}
                  className={'level-step' + (i < data.level!.index ? ' is-done' : '') + (i === data.level!.index ? ' is-now' : '')}
                >
                  {name}
                </span>
              ))}
            </div>
            <p className="level-card__hint">
              {data.level.next
                ? `فاضل ${formatNum(data.level.toNext)} نقطة وتوصل «${data.level.next}».`
                : 'وصلت أعلى مستوى — استمر في جمع النقاط.'}
            </p>
          </section>
        )}

        <div className="dash-stats dash-stats--3 dash-stats--onlight">
          <div><strong>{formatNum(data.stats?.points ?? 0)}</strong><span>إجمالي نقاطي</span></div>
          <div><strong>{formatNum(data.stats?.weekPoints ?? 0)}</strong><span>هذا الأسبوع</span></div>
          <div><strong>#{formatNum(rank)}</strong><span>ترتيبي في الفصل</span></div>
        </div>

        <section className="section">
          <div className="section__head"><h2>نقاطي هذا الأسبوع</h2><span className="section__hint">آخر ٧ أيام</span></div>
          <div className="week-card">
            <div className="week-bars">
              {week.map((d) => (
                <div className="week-bar" key={d.day}>
                  <span className="week-bar__value">{d.points || ''}</span>
                  <span className="week-bar__track">
                    <span style={{ height: Math.max(4, Math.round((d.points / top) * 100)) + '%' }} />
                  </span>
                  <span className="week-bar__day">{dayName(d.day)}</span>
                </div>
              ))}
            </div>
            <div className={'rank-move' + (moved > 0 ? ' is-up' : moved < 0 ? ' is-down' : '')}>
              <Icon name={moved >= 0 ? 'trophy' : 'info'} size={16} />
              {moved > 0
                ? `طلعت ${movedWord(moved)} — من ${ord(prev)} لـ${ord(rank)}`
                : moved < 0
                  ? `نزلت ${movedWord(-moved)} — من ${ord(prev)} لـ${ord(rank)}`
                  : `ثابت في المركز ${ord(rank)}`}
            </div>
          </div>
        </section>

        {data.lastApproval && (
          <section className="section">
            <div className="section__head"><h2>آخر اعتماد نقاط</h2></div>
            <div className="approval-card">
              <span className="approval-card__icon"><Icon name="check" size={18} /></span>
              <span className="approval-card__text">
                <strong>{data.lastApproval.title}</strong>
                <small>{timeAgo(data.lastApproval.createdAt)}</small>
              </span>
              <span className="approval-card__points">+{data.lastApproval.points}</span>
            </div>
          </section>
        )}

        {data.announcement && (
          <section className="section">
            <div className="section__head"><h2>إعلان المدرسة</h2><span className="section__hint">{timeAgo(data.announcement.at)}</span></div>
            <article className="announce-card">
              <strong>{data.announcement.title}</strong>
              <p>{data.announcement.body}</p>
              <span className="announce-card__from"><Icon name="school" size={13} /> {data.announcement.school}</span>
            </article>
          </section>
        )}

        <Link to="/report?sector=education" className="dash-primary dash-primary--student">
          <Icon name="camera" size={19} />
          <span>بلّغ عن مشكلة في مدرستك</span>
        </Link>

        <section className="section">
          <div className="section__head"><h2>بلاغاتي</h2><Link to="/reports" className="link-more">الكل</Link></div>
          {reports.length === 0 ? (
            <EmptyState icon="file" title="مفيش بلاغات لسه" text="أول بلاغ عن مدرستك هيتابع معاك من هنا." />
          ) : (
            <div className="report-list">
              {reports.map((r) => (
                <article className="report-card" key={r.id}>
                  <div className="report-card__head">
                    <span className="report-card__icon"><Icon name="file" size={18} /></span>
                    <span className="report-card__text">
                      <span className="report-card__title">{r.title}</span>
                      <span className="report-card__meta">{r.code} · {timeAgo(r.createdAt)}</span>
                    </span>
                    <span className={'chip chip--' + r.status}>{STATUS_LABEL[r.status] ?? r.status}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  )
}

// ---------- سائح ----------
function TouristDashboard({ data, act, busy }: { data: DashboardData; act: (k: string, id?: string) => void; busy: string }) {
  const navigate = useNavigate()
  const places = data.places ?? []
  const ar = (data.language ?? 'ar') === 'ar'
  const t = (a: string, e: string) => (ar ? a : e)

  return (
    <>
      <header className="dash-head dash-head--tourist">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="pin" size={20} variant="solid" /></span>
          <div className="dash-head__id">
            <strong>{data.name}</strong>
            <span>{data.country} · {t('زائر في القاهرة', 'visiting Cairo')}</span>
          </div>
          <button
            type="button"
            className="lang-toggle"
            disabled={busy === 'language'}
            onClick={() => act('language-toggle')}
          >
            {ar ? 'EN' : 'ع'}
          </button>
        </div>
        <MapView
          center={{ lat: 30.0444, lng: 31.2357 }}
          zoom={12}
          height={190}
          fitToMarkers
          caption={t('أنت في وسط القاهرة', 'You are in central Cairo')}
          markers={[
            { id: 'me', lat: 30.0444, lng: 31.2357, title: t('موقعك الحالي', 'Your location'), sub: t('وسط القاهرة', 'Central Cairo'), kind: 'user' as const },
            ...places.map((p) => ({
              id: p.id,
              lat: p.lat,
              lng: p.lng,
              title: p.name,
              sub: `${p.area} · ${p.distanceKm} ${t('كم', 'km')}`,
              glyph: placeGlyph(p.type),
            })),
          ]}
        />
      </header>

      <main className="screen__body">
        {data.embassy?.phone && <a href={`tel:${data.embassy.phone}`} className="dash-primary dash-primary--tourist">
          <Icon name="phone" size={19} />
          <span>{t('اتصل بالسفارة', 'Call the embassy')}</span>
        </a>}

        <button type="button" className="btn btn--ghost btn--block" onClick={() => navigate('/tourist')}>
          <Icon name="map" size={18} /> {t('دليل السياحة: معالم ومطاعم وفنادق', 'Tourism guide: landmarks, food and hotels')}
        </button>

        <section className="section">
          <div className="section__head">
            <h2>
              {t('أماكن قريبة', 'Nearby places')}
              <span className="count-pill">{places.length}</span>
            </h2>
          </div>
          <div className="list">
            {places.map((p: Place) => (
              <div className="row row--static" key={p.id}>
                <span className="row__icon"><Icon name="pin" size={18} /></span>
                <span className="row__text">
                  <span className="row__title">{p.name}</span>
                  <span className="row__meta">{p.type} · {p.area} · {p.open}</span>
                </span>
                <span className="row__points">{p.distanceKm} كم</span>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section__head"><h2>{t('السفارة', 'Embassy')}</h2></div>
          <div className="embassy-card">
            <strong>{data.embassy?.name}</strong>
            <span><Icon name="pin" size={14} /> {data.embassy?.address}</span>
            <span><Icon name="clock" size={14} /> {data.embassy?.hours}</span>
            <a href={`tel:${data.embassy?.phone}`} className="btn btn--ghost btn--sm">
              <Icon name="phone" size={15} /> <span className="handle" dir="ltr">{data.embassy?.phone}</span>
            </a>
          </div>
        </section>
      </main>
    </>
  )
}

function EmptyState({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon"><Icon name={icon} size={26} /></span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  )
}

export function DashboardHeaderBrand() {
  return (
    <span className="dash-brand">
      <LogoBadge size={30} />
      <Wordmark size={17} />
    </span>
  )
}
