// لجنة المراقبة: سجل النقاط لكل الحسابات، للقراءة فقط.
// الشاشة دي مش بتعرض بلاغات ولا بيانات شخصية غير الاسم — والسيرفر نفسه
// بيرفض أي مسار تاني للدور ده، مش الواجهة بس.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { api, type CommitteePoints } from '../api'
import { formatNum, timeAgo, useApp } from '../store'

export function CommitteeScreen() {
  const { user, signOut } = useApp()
  const navigate = useNavigate()
  const [data, setData] = useState<CommitteePoints | null>(null)
  const [error, setError] = useState('')
  const [only, setOnly] = useState<'all' | 'plus' | 'minus'>('all')

  useEffect(() => {
    api.committeePoints().then(setData).catch((e: Error) => setError(e.message))
  }, [])

  const entries = (data?.entries ?? []).filter((e) =>
    only === 'all' ? true : only === 'plus' ? e.points > 0 : e.points < 0)

  return (
    <div className="screen dash dash--committee">
      <header className="dash-head dash-head--committee">
        <div className="dash-head__top">
          <span className="dash-head__badge"><Icon name="shield" size={20} /></span>
          <div className="dash-head__id">
            <strong>{user?.name}</strong>
            <span>لجنة مراقبة النقاط</span>
          </div>
          <button type="button" className="icon-btn icon-btn--glass" aria-label="خروج" onClick={() => { signOut(); navigate('/login') }}>
            <Icon name="logout" size={18} />
          </button>
        </div>
        <div className="dash-stats dash-stats--4">
          <div><strong>{data ? formatNum(data.totals.count) : '…'}</strong><span>حركة مسجلة</span></div>
          <div><strong>{data ? formatNum(data.totals.awarded) : '…'}</strong><span>نقطة اتصرفت</span></div>
          <div><strong>{data ? formatNum(data.totals.spent) : '…'}</strong><span>نقطة استُبدلت</span></div>
          <div><strong>{data ? formatNum(data.totals.balance) : '…'}</strong><span>الصافي</span></div>
        </div>
      </header>

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}
        {data && (
          <p className="tour-note">
            <Icon name="lock" size={14} /> {data.note}
          </p>
        )}

        <div className="chips-row" style={{ marginBottom: 12 }}>
          {([['all', 'كل الحركات'], ['plus', 'نقاط مضافة'], ['minus', 'نقاط مستبدلة']] as const).map(([id, label]) => (
            <button key={id} type="button" className={'chip chip--filter' + (only === id ? ' is-active' : '')} onClick={() => setOnly(id)}>
              {label}
            </button>
          ))}
        </div>

        {data && entries.length === 0 && <p className="empty">مفيش حركات في الفلتر ده.</p>}

        <div className="dev-table">
          {entries.map((e) => (
            <div className="dev-table__row" key={e.id}>
              <span className="dev-table__main">{e.title}</span>
              <span className="dev-table__who">{e.userName}</span>
              <span className={'dev-table__pts ' + (e.points >= 0 ? 'is-plus' : 'is-minus')}>
                {e.points >= 0 ? '+' : '−'}{formatNum(Math.abs(e.points))}
              </span>
              <span className="dev-table__when">{timeAgo(e.at)}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
