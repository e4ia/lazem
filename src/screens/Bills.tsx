// الفواتير: الغاز والمياه والكهرباء ومصاريف المدارس — تشوف الفاتورة وتدفعها من البيت.
// الدفع هنا محاكاة: مفيش بوابة دفع متوصلة، وده مكتوب في الشاشة نفسها بصراحة.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { api, type Bill, type BillsData, type Receipt } from '../api'
import { formatDate, timeAgo } from '../store'
import { t } from '../i18n'

const TYPE: Record<string, { label: string; icon: string; color: string }> = {
  electricity: { label: t('كهرباء'), icon: 'bulb', color: '#D88012' },
  gas: { label: t('غاز'), icon: 'fire', color: '#C4633F' },
  water: { label: t('مياه'), icon: 'drop', color: '#3A7CA5' },
  school: { label: t('مصاريف مدرسة'), icon: 'school', color: '#6B7F3A' },
}

// المبالغ فيها كسور (١٢٦٫٥) فبنعرضها بالشكل المناسب
function money(amount: number) {
  return amount.toLocaleString('en-US', { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })
}

export function BillsScreen() {
  const navigate = useNavigate()
  const [data, setData] = useState<BillsData | null>(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Bill | null>(null)
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  const load = () => api.bills().then(setData).catch((e: Error) => setError(e.message))

  useEffect(() => { load() }, [])

  async function pay() {
    if (!selected) return
    setBusy(true)
    setError('')
    try {
      const res = await api.payBill(selected.id)
      setSelected(null)
      setReceipt(res.receipt)
      load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const due = (data?.bills ?? []).filter((b) => b.status === 'due')

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('الفواتير')} subtitle={t('غاز ومياه وكهرباء ومصاريف مدرسة')} onBack={() => navigate('/menu')} />

      <main className="screen__body">
        {error && <p className="alert alert--error">{error}</p>}

        {data?.simulated && (
          <p className="tour-note">
            <Icon name="info" size={14} /> {data.notice}
          </p>
        )}

        <section className="section">
          <div className="section__head">
            <h2>{t('فواتير مستحقة')}</h2>
            <span className="count-pill">{due.length}</span>
          </div>
          <div className="list">
            {due.map((b) => {
              const meta = TYPE[b.type] ?? { label: b.type, icon: 'receipt', color: '#0C1C35' }
              return (
                <button key={b.id} type="button" className="bill-row" onClick={() => setSelected(b)}>
                  <span className="bill-row__icon" style={{ background: meta.color + '1A', color: meta.color }}>
                    <Icon name={meta.icon} size={19} />
                  </span>
                  <span className="bill-row__text">
                    <span className="bill-row__title">{b.provider}</span>
                    <span className="bill-row__meta">{meta.label} · {b.period} · استحقاق {formatDate(b.dueDate)}</span>
                  </span>
                  <span className="bill-row__amount">
                    {money(b.amount)}
                    <small>{t('جنيه')}</small>
                  </span>
                </button>
              )
            })}
            {data && due.length === 0 && <p className="empty">{t('مفيش فواتير مستحقة. كل حاجة مدفوعة.')}</p>}
          </div>
        </section>

        <section className="section">
          <div className="section__head">
            <h2>{t('سجل المدفوعات')}</h2>
            <span className="count-pill">{data?.receipts.length ?? 0}</span>
          </div>
          <div className="list">
            {(data?.receipts ?? []).map((r) => (
              <div className="row row--static" key={r.id}>
                <span className="row__icon"><Icon name="check-circle" size={19} /></span>
                <span className="row__text">
                  <span className="row__title">{r.provider}</span>
                  <span className="row__meta">إيصال {r.receiptNo} · {timeAgo(r.at)}</span>
                </span>
                <span className="row__points">{money(r.amount)} جنيه</span>
              </div>
            ))}
            {data?.receipts.length === 0 && <p className="empty">{t('لسه مفيش مدفوعات.')}</p>}
          </div>
        </section>
      </main>

      {/* شيت الفاتورة: التفاصيل ثم تأكيد الدفع */}
      {selected && (
        <div className="sheet-backdrop" onClick={() => setSelected(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head">
              <h3>{TYPE[selected.type]?.label ?? t('فاتورة')}</h3>
              <button type="button" className="icon-btn icon-btn--light" onClick={() => setSelected(null)} aria-label={t('إغلاق')}>
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="sheet__body">
              <div className="bill-total">
                <span>{t('المبلغ المطلوب')}</span>
                <strong>{money(selected.amount)} <small>{t('جنيه')}</small></strong>
              </div>

              <div className="kv">
                <div className="kv__row"><span>{t('الجهة')}</span><strong>{selected.provider}</strong></div>
                <div className="kv__row"><span>{t('رقم الحساب')}</span><strong dir="ltr">{selected.account}</strong></div>
                <div className="kv__row"><span>{t('الفترة')}</span><strong>{selected.period}</strong></div>
                <div className="kv__row"><span>{t('آخر موعد')}</span><strong>{formatDate(selected.dueDate)}</strong></div>
              </div>

              <p className="sheet__note">{data?.notice}</p>

              <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={pay}>
                {busy ? t('بيسجّل الدفع…') : t('تأكيد الدفع (محاكاة) — {0} جنيه', { 0: money(selected.amount) })}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* الإيصال */}
      {receipt && (
        <div className="sheet-backdrop" onClick={() => setReceipt(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head">
              <h3>{t('إيصال دفع')}</h3>
              <button type="button" className="icon-btn icon-btn--light" onClick={() => setReceipt(null)} aria-label={t('إغلاق')}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="sheet__body">
              <div className="receipt">
                <span className="receipt__stamp"><Icon name="check-circle" size={22} /></span>
                <strong>{money(receipt.amount)} جنيه</strong>
                <span>{receipt.provider}</span>
                <span className="receipt__no" dir="ltr">{receipt.receiptNo}</span>
                <small>{formatDate(receipt.at)}</small>
              </div>
              <p className="sheet__note">{t('ده إيصال محاكاة للعرض — مفيش مبلغ اتحصل فعلًا. التحصيل الحقيقي بيتم بعد اتفاقية مع بوابة دفع معتمدة.')}</p>
              <button type="button" className="btn btn--primary btn--block" onClick={() => setReceipt(null)}>{t('تم')}</button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  )
}
