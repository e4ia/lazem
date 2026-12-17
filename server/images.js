// صور المستخدمين: بنتحقق من البايتات نفسها، وبنعيد الترميز (بيمسح EXIF والبيانات الوصفية)،
// وبنحدد أقصى أبعاد قبل التخزين. الصورة اللي بترجع من هنا هي اللي بتتحفظ — مش الأصل.

import sharp from 'sharp'

const MAX_INPUT_BYTES = 4 * 1024 * 1024
const MAX_PIXELS = 12_000_000

// value: data URL (png/jpeg/webp). بيرجع { ok, dataUrl, width, height, bytes }
export async function sanitizePhoto(value, { max = 1400, quality = 72 } = {}) {
  if (typeof value !== 'string' || value.length > 6_000_000) return { ok: false }
  const match = /^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
  if (!match) return { ok: false }

  const bytes = Buffer.from(match[2], 'base64')
  if (!bytes.length || bytes.length > MAX_INPUT_BYTES) return { ok: false }
  // لازم البايتات تكون هي نفسها اللي في النص (مش base64 تالف)
  if (bytes.toString('base64').replace(/=+$/, '') !== match[2].replace(/=+$/, '')) return { ok: false }

  const format = match[1] === 'jpg' ? 'jpeg' : match[1]
  try {
    const image = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: 'warning' })
    const meta = await image.metadata()
    if (meta.format !== format) return { ok: false }
    if ((meta.pages ?? 1) !== 1) return { ok: false }
    if (!meta.width || !meta.height || meta.width * meta.height > MAX_PIXELS) return { ok: false }

    // rotate() من غير زاوية بيطبّق اتجاه EXIF وبعدها بيتشال مع باقي البيانات الوصفية
    const out = await image
      .rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer()
    if (!out.length || out.length > MAX_INPUT_BYTES) return { ok: false }
    return {
      ok: true,
      dataUrl: `data:image/jpeg;base64,${out.toString('base64')}`,
      bytes: out.length,
    }
  } catch {
    return { ok: false }
  }
}

// صور صغيرة (أفاتار) — مربع ٢٥٦ بكسل
export function sanitizeAvatar(value) {
  return sanitizePhoto(value, { max: 256, quality: 78 })
}
