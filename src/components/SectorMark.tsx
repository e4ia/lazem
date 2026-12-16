// شعار الوزارة جوه بلاطة بتحترم نسبة أبعاد الشعار:
// الشعارات المربعة بتاخد بلاطة مربعة، واللوجوهات العريضة بتاخد بلاطة 2:1 عشان ماتتسحقش.
// لو الصورة فشلت أو مفيش شعار، بنرجع للأيقونة المليانة بلون القطاع.

import { useState } from 'react'
import type { Sector } from '../data'
import { Icon } from './Icon'
import { t } from '../i18n'

export function SectorMark({ sector, size = 44 }: { sector: Sector; size?: number }) {
  const [failed, setFailed] = useState(false)
  const [ratio, setRatio] = useState(1)
  const showEmblem = !!sector.emblem && !failed
  const wide = ratio > 1.55
  const width = showEmblem && wide ? Math.round(size * 1.9) : size

  return (
    <span
      className={
        'sector-mark' +
        (showEmblem ? ' sector-mark--logo' : '') +
        (showEmblem && wide ? ' sector-mark--wide' : '')
      }
      style={{
        width,
        height: size,
        background: showEmblem ? '#FFFFFF' : sector.tint,
        color: sector.color,
      }}
    >
      {showEmblem ? (
        <img
          src={sector.emblem}
          alt={t('شعار ') + sector.name}
          loading="lazy"
          onLoad={(e) => {
            const img = e.currentTarget
            if (img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight)
          }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon name={sector.icon} size={Math.round(size * 0.55)} variant="solid" />
      )}
    </span>
  )
}
