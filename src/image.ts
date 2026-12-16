// تصغير الصورة قبل رفعها: بيقلل حجم البيانات وبيسرّع التطبيق على النت الضعيف.

export function fileToDataUrl(file: File, maxSize = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('مش قادر أعالج الصورة'))
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      }
      img.onerror = () => reject(new Error('الصورة مش مقروءة'))
      img.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('مش قادر أقرأ الملف'))
    reader.readAsDataURL(file)
  })
}
