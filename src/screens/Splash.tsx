// شاشة البداية: اللوتس بيتكوّن بتلة ورا بتلة، النقطة الذهبية بتظهر آخر حاجة،
// بعدها اسم «لازم» بيتكتب، ثم شريط التحميل. أول تشغيل بياخد ~٣ ثواني،
// والتشغيلات اللي بعدها أقصر وبيظهر زرار «تخطي» بعد ثانية.

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lotus, Wordmark } from '../components/Logo'
import { useApp } from '../store'
import { t } from '../i18n'

type Timing = {
  stagger: number // الفرق بين بتلة وبتلة
  petal: number // مدة ظهور البتلة
  dot: number // وقت ظهور النقطة الذهبية
  word: number // وقت بداية كتابة الاسم
  tag: number // الجملة التعريفية
  bar: number // شريط التحميل
  total: number // الشاشة كلها
  skip: number | null // وقت ظهور «تخطي»
}

const FULL: Timing = { stagger: 105, petal: 420, dot: 820, word: 1020, tag: 1560, bar: 1700, total: 3000, skip: null }
const SHORT: Timing = { stagger: 60, petal: 300, dot: 430, word: 620, tag: 950, bar: 1050, total: 1800, skip: 1000 }
const CALM: Timing = { stagger: 0, petal: 0, dot: 0, word: 0, tag: 0, bar: 0, total: 900, skip: 400 }

const SEEN_KEY = 'lazem.seenSplash'
const SPLASH_KEY = 'lazem.splash' // full | short (بيتظبط من الإعدادات)
const ANIM_KEY = 'lazem.animations' // on | off

function prefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Splash() {
  const navigate = useNavigate()
  const { user } = useApp()
  const go = () => navigate(user ? '/home' : '/login', { replace: true })

  const [showSkip, setShowSkip] = useState(false)

  // أول تشغيل؟ الطول الافتراضي بيتحدد من كده، وبعد كده إعدادات المستخدم
  const firstRun = useMemo(() => {
    try { return !localStorage.getItem(SEEN_KEY) } catch { return true }
  }, [])

  const timing = useMemo(() => {
    let animOn = !prefersReduced()
    let length: 'full' | 'short' = firstRun ? 'full' : 'short'
    try {
      const stored = localStorage.getItem(ANIM_KEY)
      if (stored === 'off') animOn = false
      if (stored === 'on') animOn = true
      if (!firstRun) {
        const saved = localStorage.getItem(SPLASH_KEY)
        if (saved === 'full' || saved === 'short') length = saved
      }
    } catch { /* التخزين مقفول — نكمل بالإعدادات الافتراضية */ }
    if (!animOn) return CALM
    return length === 'full' ? FULL : SHORT
  }, [firstRun])

  useEffect(() => {
    try { localStorage.setItem(SEEN_KEY, '1') } catch { /* مش مشكلة */ }

    const timers: ReturnType<typeof setTimeout>[] = []
    timers.push(setTimeout(go, timing.total))
    if (timing.skip !== null) {
      timers.push(setTimeout(() => setShowSkip(true), timing.skip))
    }
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timing, user])

  return (
    <div
      className={'splash' + (timing === CALM ? ' splash--calm' : '')}
      onClick={go}
      style={
        {
          '--petal-stagger': `${timing.stagger}ms`,
          '--petal-dur': `${timing.petal}ms`,
          '--dot-delay': `${timing.dot}ms`,
          '--word-delay': `${timing.word}ms`,
          '--tag-delay': `${timing.tag}ms`,
          '--bar-delay': `${timing.bar}ms`,
          '--bar-dur': `${Math.max(300, timing.total - timing.bar)}ms`,
        } as React.CSSProperties
      }
    >
      <div className="splash__mark">
        <Lotus size={152} className="splash__lotus" animate={timing !== CALM} />
      </div>

      <Wordmark size={48} className="splash__name" />
      <p className="splash__tagline">{t('كل خدمات مصر.. في مكان واحد')}</p>

      <div className="splash__progress">
        <span />
      </div>

      <p className="splash__footer">{t('مبادرة مصر الرقمية · نسخة تجريبية')}</p>

      {showSkip && (
        <button
          type="button"
          className="splash__skip"
          onClick={(e) => { e.stopPropagation(); go() }}
        >{t('تخطي')}</button>
      )}
    </div>
  )
}
