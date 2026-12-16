// خطوة الصورة: بنعرض اسم الصورة اللي اترفعت وبنطلب من السائح يختار المعلم من المكتبة.
// (مفيش تحليل صورة آلي — ده مكتوب في الشاشة نفسها بصراحة.)

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { pick, t, useI18n } from '../i18n'
import { api, type Landmark } from '../api'

export function TouristPhotoScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { lang } = useI18n()
  const [landmarks, setLandmarks] = useState<Landmark[]>([])
  const fileName = params.get('name') ?? ''
  const why = params.get('why') ?? 'library'

  // سبب الرجوع للمكتبة — بنقوله بصراحة للسائح
  const whyText =
    why === 'ai'
      ? 'شوفنا الصورة بس مش متأكدين من المعلم. اختار الأقرب من المكتبة.'
      : why === 'ai-error'
        ? 'خدمة التعرف مش متاحة دلوقتي. اختار المعلم من المكتبة.'
        : 'التعرف الآلي مش متسطب على السيرفر، فبنستخدم مكتبة المعالم المختارة.'

  useEffect(() => {
    api.tourist('DE').then((d) => setLandmarks(d.landmarks)).catch(() => setLandmarks([]))
  }, [])

  return (
    <div className="screen">
      <ScreenHeader title={t('صوّر مكان')} onBack={() => navigate('/tourist')} />

      <main className="screen__body">
        <p className="tour-note">
          <Icon name="info" size={14} /> {t('مش بنعرّف الصور تلقائيًا: دي مكتبة معالم مختارة ومتأكدين منها. ارفع صورتك للمقارنة، أو اختار المعلم من المكتبة واقرأ تاريخه بلغتك.')}
        </p>

        {fileName && (
          <div className="plan-card">
            <strong>{t('ارفع صورة')}: {fileName}</strong>
            <p>{whyText}</p>
          </div>
        )}

        <div className="lm-grid">
          {landmarks.map((lm) => (
            <button key={lm.id} type="button" className="lm-card" onClick={() => navigate(`/tourist/landmark/${lm.id}`)}>
              <img src={lm.photo} alt={pick(lm.name, lang)} loading="lazy" />
              <span className="lm-card__name">{pick(lm.name, lang)}</span>
              <span className="lm-card__city">{pick(lm.city, lang)}</span>
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}
