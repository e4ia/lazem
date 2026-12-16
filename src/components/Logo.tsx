// هوية «لازم»: زهرة اللوتس (تيل + كحلي) بنقطة ذهبية فوقها، والاسم «لازم» بالكحلي.
// العلامة مرسومة SVG بمسارات هندسية، فبتبان حادة على أي مقاس (فافيكون 16px لحد السبلاش).



const NAVY = '#0C1C35'
const TEAL = '#12A493'

// مسارات البتلات — من الأطراف للنص، فالترتيب ده هو ترتيب ظهورها في السبلاش
const PETAL_PATHS = [
  'M64 84 C40 88 16 78 10 52 C28 62 52 74 64 84 Z',
  'M64 84 C88 88 112 78 118 52 C100 62 76 74 64 84 Z',
  'M64 82 C44 80 24 60 26 30 C40 48 56 68 64 82 Z',
  'M64 82 C84 80 104 60 102 30 C88 48 72 68 64 82 Z',
  'M64 80 C42 72 28 36 42 14 C54 32 60 60 64 80 Z',
  'M64 80 C86 72 100 36 86 14 C74 32 68 60 64 80 Z',
  'M64 80 C50 62 50 30 64 12 C78 30 78 62 64 80 Z',
]
const PETAL_FILLS = ['lz-teal', 'lz-teal', 'lz-navy', 'lz-navy', 'lz-teal', 'lz-teal', 'lz-gold']

export function Lotus({
  size = 64,
  gap = '#FFFFFF',
  className = '',
  animate = false,
}: {
  size?: number
  /** لون الفراغات بين البتلات — بيتغيّر حسب خلفية المكان */
  gap?: string
  className?: string
  /** تشغيل ظهور البتلات واحدة ورا التانية (بيستخدم في السبلاش) */
  animate?: boolean
}) {
  return (
    <svg
      viewBox="0 0 128 92"
      width={size}
      height={(size * 92) / 128}
      className={'lotus ' + (animate ? 'lotus--animate ' : '') + className}
      role="img"
      aria-label="لازم"
    >
      <defs>
        <linearGradient id="lz-teal" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#0B7F79" />
          <stop offset="100%" stopColor="#22C3AE" />
        </linearGradient>
        <linearGradient id="lz-navy" x1="0" y1="1" x2="1" y2="0">
          <stop className="lotus__navy-a" offset="0%" stopColor="#0C1C35" />
          <stop className="lotus__navy-b" offset="100%" stopColor="#1D4666" />
        </linearGradient>
        <linearGradient id="lz-gold" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#D88012" />
          <stop offset="55%" stopColor="#F1AC13" />
          <stop offset="100%" stopColor="#FFC94D" />
        </linearGradient>
      </defs>

      {/* النقطة الذهبية فوق الزهرة — آخر حاجة بتظهر */}
      <circle className="lotus__dot" cx="64" cy="5" r="4.8" fill="#F1AC13" />

      {/* طبقة بيضاء تحت البتلات — دي اللي بتعمل الفراغات الرفيعة بينها */}
      <g strokeLinejoin="round" strokeLinecap="round">
        {PETAL_PATHS.map((d, i) => (
          <path
            key={'g' + i}
            className="lotus__petal-gap"
            style={{ animationDelay: `calc(var(--petal-stagger, 0ms) * ${i})` }}
            d={d}
            fill={gap}
            stroke={gap}
            strokeWidth="6"
          />
        ))}
      </g>

      {/* البتلات نفسها */}
      <g strokeLinejoin="round" strokeLinecap="round">
        {PETAL_PATHS.map((d, i) => (
          <path
            key={'p' + i}
            className="lotus__petal"
            style={{ animationDelay: `calc(var(--petal-stagger, 0ms) * ${i})` }}
            d={d}
            fill={`url(#${PETAL_FILLS[i]})`}
            stroke={`url(#${PETAL_FILLS[i]})`}
            strokeWidth="2.6"
          />
        ))}
        <path d="M64 72 C55 56 55 34 64 20 C73 34 73 56 64 72 Z" fill="#FFDD8A" opacity=".45" stroke="none" />
      </g>
    </svg>
  )
}

// الاسم «لازم» — نص حقيقي بخط Cairo عشان يفضل حاد ومقروء لكل قارئ شاشة
export function Wordmark({
  size = 30,
  color = NAVY,
  className = '',
}: {
  size?: number
  color?: string
  className?: string
}) {
  return (
    <span className={'wordmark ' + className} style={{ fontSize: size, color }}>لازم</span>
  )
}

// العلامة الكاملة: اللوتس + الاسم + الجملة التعريفية (تحت بعض)
export function LogoLockup({
  markSize = 96,
  wordSize = 38,
  taglineSize = 13,
  color = NAVY,
  muted = '#4B5F76',
  gap = '#FFFFFF',
  tagline = 'كل خدمات مصر.. في مكان واحد',
  className = '',
}: {
  markSize?: number
  wordSize?: number
  taglineSize?: number
  color?: string
  muted?: string
  gap?: string
  tagline?: string
  className?: string
}) {
  return (
    <div className={'lockup ' + className}>
      <Lotus size={markSize} gap={gap} className="lockup__mark" />
      <Wordmark size={wordSize} color={color} />
      <span className="lockup__tagline" style={{ fontSize: taglineSize, color: muted }}>
        {tagline}
      </span>
    </div>
  )
}

// شارة بيضاء صغيرة فيها اللوتس — للهيدر والأماكن الغامقة
export function LogoBadge({ size = 40, gap = '#FFFFFF' }: { size?: number; gap?: string }) {
  return (
    <span className="logo-badge" style={{ width: size, height: size }}>
      <Lotus size={size * 0.72} gap={gap} />
    </span>
  )
}

export const BRAND = { navy: NAVY, teal: TEAL, gold: '#F1AC13' }
