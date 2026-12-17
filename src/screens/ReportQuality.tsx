import { Link, Navigate, useParams } from 'react-router-dom'
import type { QualityMark, QualityThreshold, ReportRestriction } from '../api'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { formatNum, useApp } from '../store'

export function WarningProgress({ count, next }: { count: number; next: QualityThreshold | null }) {
  return <div className="quality-progress">
    <strong>عدد التحذيرات: {formatNum(count)}</strong>
    {next && <p>عند التحذير {formatNum(next.count)}: {next.summary}</p>}
  </div>
}

function Guidance({ mark }: { mark: QualityMark }) {
  return <section className="quality-guidance">
    <h2>كان المفروض تعمل إيه؟</h2>
    <p>{mark.guidance}</p>
    <ol>{mark.steps.map((step) => <li key={step}>{step}</li>)}</ol>
  </section>
}

export function ReportQualityScreen() {
  const { reportId } = useParams()
  const { reports, user } = useApp()
  const report = reports.find((r) => r.id === reportId)
  const mark = report?.quality
  if (!report || !mark) return <Navigate to="/reports" replace />
  return <div className="screen">
    <ScreenHeader title="جودة البلاغات" />
    <main className="screen__body quality-screen">
      <section className="quality-panel">
        <span className="case-helper__icon"><Icon name="alert" size={22} /></span>
        <h1>{mark.title}</h1>
        <p>{mark.summary}</p>
        <p><strong>{report.title}</strong> · <bdi dir="ltr">{report.code}</bdi></p>
        <dl><div><dt>السبب</dt><dd>{mark.label}</dd></div><div><dt>النقاط المخصومة</dt><dd>{formatNum(mark.deducted)}</dd></div></dl>
      </section>
      <Guidance mark={mark} />
      <WarningProgress count={user?.reportQuality?.count ?? mark.count} next={user?.reportQuality?.next ?? null} />
      {user?.reportQuality?.complaintReview && <p className="prototype-notice">الحالة محالة لمراجعة بشرية بخصوص محضر؛ لم يُرسل محضر من التطبيق.</p>}
      <Link to="/reports" className="btn btn--primary btn--block">رجوع لبلاغاتي</Link>
    </main>
  </div>
}

export function AccountRestrictionScreen({ restriction, onBack }: { restriction: ReportRestriction; onBack: () => void }) {
  const until = new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Cairo' }).format(new Date(restriction.until))
  return <div className="screen">
    <ScreenHeader title="الدخول للحساب موقوف" onBack={onBack} />
    <main className="screen__body quality-screen">
      <section className="quality-panel">
        <span className="case-helper__icon"><Icon name="lock" size={22} /></span>
        <h1>{restriction.title}</h1>
        <p>بسبب تكرار علامات جودة البلاغات. آخر علامة: <strong>{restriction.label}</strong> · <bdi dir="ltr">{restriction.reportCode}</bdi></p>
        <p>{restriction.summary}</p>
        <dl><div><dt>تقدر ترجع بعد</dt><dd>{until} (بتوقيت القاهرة)</dd></div><div><dt>النقاط المخصومة</dt><dd>{formatNum(restriction.deducted)}</dd></div></dl>
      </section>
      <Guidance mark={restriction} />
      <WarningProgress count={restriction.count} next={restriction.next} />
      <button type="button" className="btn btn--primary btn--block" onClick={onBack}>رجوع لتسجيل الدخول</button>
    </main>
  </div>
}
