// خريطة حقيقية بـ Leaflet + OpenStreetMap، والمكتبة متحمّلة من الـ bundle مش من CDN.
// لو بلاطات الخريطة فشلت (مفيش نت)، الخريطة بتفضل شغالة: سطح مرسوم + العلامات + النصوص.

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { glyphPaths } from './Icon'

export type MapMarker = {
  id: string
  lat: number
  lng: number
  title: string
  sub?: string
  // نوع العلامة: مكان على الخريطة، أو موقع المستخدم نفسه
  kind?: 'place' | 'user'
  // أيقونة جوه الدبوس (من عائلة أيقونات لازم)
  glyph?: string
}

type Props = {
  center: { lat: number; lng: number }
  zoom?: number
  markers?: MapMarker[]
  draggablePin?: boolean
  onPick?: (lat: number, lng: number) => void
  height?: number
  caption?: string
  // لو true الخريطة بتوسّع نفسها عشان تشيل كل العلامات
  fitToMarkers?: boolean
}

// حدود مصر — الخريطة مش بتطلع برّه البلد
const EGYPT_BOUNDS = L.latLngBounds([22.0, 24.7], [31.7, 36.9])
const MIN_ZOOM = 6
const MAX_ZOOM = 17

// دبوس المكان: دمعة كحلي جواها أيقونة بيضا — علامة واضحة مش نقطة
const pinIcon = (glyph = 'pin') =>
  L.divIcon({
    className: 'map-place-pin',
    html:
      '<svg viewBox="0 0 30 38" width="30" height="38" aria-hidden="true">' +
      '<path d="M15 36.4C15 36.4 3.4 24.2 3.4 14.4a11.6 11.6 0 1 1 23.2 0c0 9.8-11.6 22-11.6 22Z" ' +
      'fill="#0C1C35" stroke="#fff" stroke-width="2.2"/>' +
      '<g transform="translate(9.3 8.8) scale(0.475)" fill="none" stroke="#fff" stroke-width="3.4" ' +
      'stroke-linecap="round" stroke-linejoin="round">' +
      glyphPaths(glyph).map((d) => `<path d="${d}"/>`).join('') +
      '</g></svg>',
    iconSize: [30, 38],
    iconAnchor: [15, 37],
    popupAnchor: [0, -34],
  })

const dotIcon = (kind: 'place' | 'user') => {
  const user = kind === 'user'
  return L.divIcon({
    className: 'map-dot' + (user ? ' map-dot--user' : ''),
    html: '<span></span>',
    iconSize: user ? [22, 22] : [18, 18],
    iconAnchor: user ? [11, 11] : [9, 9],
    popupAnchor: [0, -8],
  })
}

import { t } from '../i18n'

export function MapView({
  center, zoom = 13, markers = [], draggablePin = false, onPick, height = 180, caption, fitToMarkers = false,
}: Props) {
  const box = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const pinRef = useRef<L.Marker | null>(null)
  const [tilesFailed, setTilesFailed] = useState(false)

  // إنشاء الخريطة مرة واحدة
  useEffect(() => {
    if (!box.current || mapRef.current) return
    const map = L.map(box.current, {
      center: [center.lat, center.lng],
      zoom,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      maxBounds: EGYPT_BOUNDS,
      maxBoundsViscosity: 0.9,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false,
    })
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      bounds: EGYPT_BOUNDS,
      attribution: '© OpenStreetMap',
    })
    tiles.on('tileerror', () => setTilesFailed(true))
    tiles.addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // تحديث المركز
  useEffect(() => {
    mapRef.current?.setView([center.lat, center.lng], mapRef.current.getZoom())
  }, [center.lat, center.lng])

  // العلامات الثابتة
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const layer = L.layerGroup().addTo(map)
    // أي علامة ناقصة إحداثيات بتتجاهل بدل ما تكسر الخريطة
    const good = markers.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng))
    good.forEach((m) => {
      const icon = m.kind === 'user' ? dotIcon('user') : pinIcon(m.glyph)
      // البالون بيتبني كعناصر DOM عشان النص يفضل نص ومينفعش يتحوّل HTML (حماية من XSS)
      const popup = document.createElement('div')
      const strong = document.createElement('strong')
      strong.textContent = m.title
      popup.appendChild(strong)
      if (m.sub) {
        popup.appendChild(document.createElement('br'))
        const span = document.createElement('span')
        span.textContent = m.sub
        popup.appendChild(span)
      }
      L.marker([m.lat, m.lng], { icon }).bindPopup(popup).addTo(layer)
    })
    // نوسّع الخريطة على كل العلامات + موقع المستخدم
    if (fitToMarkers && good.length) {
      const pts = good.map((m) => [m.lat, m.lng] as [number, number])
      pts.push([center.lat, center.lng])
      map.fitBounds(L.latLngBounds(pts).pad(0.12), {
        maxZoom: 14, animate: false, paddingTopLeft: [12, 46], paddingBottomRight: [12, 14],
      })
    }
    return () => {
      layer.remove()
    }
  }, [markers])

  // الدبوس اللي بيتسحب (خطوة الموقع في البلاغ)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !draggablePin) return
    const pin = L.marker([center.lat, center.lng], {
      draggable: true,
      icon: L.divIcon({
        className: 'map-pin',
        html: '<span></span>',
        iconSize: [26, 26],
        iconAnchor: [13, 26],
      }),
    }).addTo(map)
    pin.on('dragend', () => {
      const p = pin.getLatLng()
      onPick?.(p.lat, p.lng)
    })
    pinRef.current = pin
    return () => {
      pin.remove()
      pinRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draggablePin])

  useEffect(() => {
    pinRef.current?.setLatLng([center.lat, center.lng])
  }, [center.lat, center.lng])

  return (
    <div className={'map-view' + (tilesFailed ? ' map-view--offline' : '')} style={{ height }}>
      <div ref={box} className="map-view__canvas" />
      {tilesFailed && (
        <span className="map-view__offline-note">
          <span className="map-view__pin-dot" />{t('الخريطة شغالة بدون صور البلاطات (مفيش نت)')}</span>
      )}
      {caption && <span className="map-card__label">{caption}</span>}
    </div>
  )
}
