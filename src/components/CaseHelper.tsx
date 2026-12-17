import { useState } from 'react'
import { Icon } from './Icon'
import type { CaseAnswer } from '../api'
import type { AgencySector } from '../agencies'
import rules from '../shared/case-rules.json'
import economy from '../shared/economy.json'
import { formatNum } from '../store'

export function CaseHelper({ sector, severity, onResult }: {
  sector: AgencySector; severity: 'low' | 'mid' | 'high'; onResult: (answers: CaseAnswer[] | undefined) => void
}) {
  const [open, setOpen] = useState(false)
  const [answers, setAnswers] = useState<CaseAnswer[]>([])
  const [other, setOther] = useState('')
  const [writing, setWriting] = useState(false)
  const rule = rules[sector]
  const complete = answers.length > 0 && (answers[0].id !== 'simple' || answers.length === 2)
  const followup = answers[0]?.id === 'simple' && !complete
  const self = complete && severity !== 'high' && answers[0].id === 'simple' && answers[1]?.id === 'safe'
  const options = followup ? [{ id: 'safe', label: 'أيوه، أقدر أعملها بأمان ومن غير تصريح' }, { id: 'unsafe', label: 'لأ، فيه خطر أو محتاجة تصريح أو مساعدة' }] : [{ id: 'simple', label: rule.simple }, { id: 'official', label: rule.official }]
  const { numerator, denominator } = economy.officialShare
  const points = economy.report[severity] * numerator / denominator

  function choose(answer: CaseAnswer) {
    const next = [...answers, answer]
    setAnswers(next); setWriting(false); setOther('')
    onResult(next[0].id !== 'simple' || next.length === 2 ? next : undefined)
  }

  function reset() {
    setAnswers([]); setOther(''); setWriting(false); onResult(undefined)
  }

  return (
    <section className="case-helper" aria-labelledby="case-helper-heading">
      <div className="case-helper__head">
        <span className="case-helper__icon"><Icon name="sparkles" size={20} /></span>
        <div><h3 id="case-helper-heading">مساعد الحالة</h3><p>اختيارات قصيرة تساعدك تعرف تعمل إيه.</p></div>
        {!open && <button type="button" className="btn btn--soft btn--sm" onClick={() => setOpen(true)}>ابدأ</button>}
      </div>
      {open && (complete ? <div className="case-helper__result" aria-live="polite">
        <strong>{self ? 'تقدر تعملها بنفسك' : 'الحالة دي محتاجة جهة رسمية'}</strong>
        {self ? <><ol>{rule.steps.map((step) => <li key={step}>{step}</li>)}</ol><p>لو الخطوات مش مناسبة لحالتك، ابدأ تاني واختار «شيء آخر».</p></> : <>
          <p>أنت معفي من التعامل مع الحالة بنفسك. ابعت البلاغ عشان الجهة المختصة تراجعه، وشكرًا على بلاغك.</p>
          <p className="case-helper__reward">عند الحل: {formatNum(points)} نقطة (ثلاثة أرباع المكافأة).</p>
          {severity === 'high' && <p>لو فيه خطر فوري، اتصل بالطوارئ فورًا. ما تستناش رد التطبيق.</p>}
        </>}
      </div> : <div className="case-helper__question">
        <strong>{followup ? 'تقدر تعمل كده بأمان، من غير خطر أو تصريح؟' : rule.question}</strong>
        <div className="case-helper__choices">
          {options.map(({ id, label }) => <button key={id} type="button" className="btn btn--ghost" onClick={() => choose({ id })}>{label}</button>)}
          <button type="button" className="btn btn--ghost" aria-expanded={writing} onClick={() => setWriting(true)}>شيء آخر</button>
        </div>
        {writing && <>
          <label className="field"><span className="field__label">اكتب الحالة بدون بيانات شخصية</span>
            <div className="field__box field__box--area"><textarea rows={2} maxLength={250} value={other} onChange={(e) => setOther(e.target.value)} /></div>
          </label>
          <button type="button" className="btn btn--soft btn--sm" disabled={other.trim().length < 3} onClick={() => choose({ id: 'other', text: other.trim() })}>اعرض النتيجة</button>
        </>}
      </div>)}
      {open && <div className="case-helper__actions">
        {answers.length > 0 && <button type="button" className="btn btn--soft btn--sm" onClick={reset}>ابدأ من جديد</button>}
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => { reset(); setOpen(false) }}>امسح الاختيارات واقفل</button>
      </div>}
    </section>
  )
}
