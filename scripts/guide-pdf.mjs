// بيحوّل README.md لـ PDF عربي جاهز للتسليم.
// بيستخدم Chrome الموجود في البيئة (نفس اللي بيصوّر الشاشات) وبيطبع A4.
// التشغيل: node scripts/guide-pdf.mjs

import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const ROOT = path.resolve(import.meta.dirname, '..')
const md = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

// ماركداون بسيط: عناوين، جداول، قوايم، كود، فقرات — كفاية للدليل ده
function toHtml(source) {
  const lines = source.split('\n')
  const out = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]

    if (/^```/.test(line)) {
      const body = []
      i += 1
      while (i < lines.length && !/^```/.test(lines[i])) { body.push(lines[i]); i += 1 }
      i += 1
      out.push(`<pre dir="ltr"><code>${esc(body.join('\n'))}</code></pre>`)
      continue
    }

    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)[0].length
      const text = line.replace(/^#+\s*/, '')
      out.push(`<h${level}>${inline(text)}</h${level}>`)
      i += 1
      continue
    }

    if (/^---+$/.test(line.trim())) { out.push('<hr/>'); i += 1; continue }

    // جدول
    if (/^\|/.test(line) && /^\|[\s:|-]+\|$/.test((lines[i + 1] || '').trim())) {
      const head = line.split('|').slice(1, -1).map((c) => c.trim())
      i += 2
      const rows = []
      while (i < lines.length && /^\|/.test(lines[i])) {
        rows.push(lines[i].split('|').slice(1, -1).map((c) => c.trim()))
        i += 1
      }
      out.push(
        '<table><thead><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table>',
      )
      continue
    }

    // قايمة نقط
    if (/^-\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^-\s+/.test(lines[i])) { items.push(lines[i].replace(/^-\s+/, '')); i += 1 }
      out.push('<ul>' + items.map((t) => `<li>${inline(t)}</li>`).join('') + '</ul>')
      continue
    }

    if (!line.trim()) { i += 1; continue }

    // فقرة (بنجمع السطور المتصلة)
    const para = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|\||-\s|---)/.test(lines[i])) {
      para.push(lines[i])
      i += 1
    }
    out.push(`<p>${inline(para.join(' '))}</p>`)
  }
  // عنوان + الفقرة اللي بعده + الجدول بيتقفلوا مع بعض، فمفيش عنوان بيقعد
  // لوحده في آخر صفحة وجدوله بيبدأ في اللي بعدها
  let html = out.join('\n')

  // عنوان + جدول (وكمان الفقرة اللي بعد الجدول) بيتقفلوا مع بعض
  html = html.replace(
    /(<h2>(?:(?!<\/h2>)[\s\S])*<\/h2>\s*(?:<p>(?:(?!<\/p>)[\s\S])*<\/p>\s*)?)(<table>[\s\S]*?<\/table>(?:\s*<p>(?:(?!<\/p>)[\s\S])*<\/p>)?)/g,
    '<div class="keep">$1$2</div>',
  )

  // عنوان + قايمة قصيرة: كمان مع بعض، عشان العنوان مايفضلش لوحده في آخر صفحة
  html = html.replace(
    /(<h2>(?:(?!<\/h2>)[\s\S])*<\/h2>\s*)(<ul>[\s\S]*?<\/ul>)/g,
    (all, head, list) => (list.split('<li>').length - 1 <= 8 ? `<div class="keep">${head}${list}</div>` : all),
  )

  return html
}

const fontDir = path.join(ROOT, 'public/fonts')
const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>لازم · دليل قصير للجنة التحكيم</title>
<style>
  @font-face { font-family: 'Cairo'; src: url('file://${fontDir}/cairo-arabic.woff2') format('woff2'); font-weight: 400 700; }
  @font-face { font-family: 'Cairo'; src: url('file://${fontDir}/cairo-latin.woff2') format('woff2'); unicode-range: U+0000-00FF; font-weight: 400 700; }
  @page { size: A4; margin: 13mm 14mm 12mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Cairo', 'Noto Sans Arabic', sans-serif; font-size: 9.8pt; line-height: 1.68; color: #16202E; margin: 0; }
  h1 { font-size: 19pt; color: #0C1C35; margin: 0 0 3mm; padding-bottom: 2.5mm; border-bottom: 2px solid #0E8F84; }
  h2 { font-size: 13pt; color: #0C1C35; margin: 4.4mm 0 1.6mm; page-break-after: avoid; }
  h3 { font-size: 11.5pt; color: #0E8F84; margin: 5mm 0 1.5mm; page-break-after: avoid; }
  p { margin: 0 0 2.1mm; text-align: justify; }
  ul { margin: 0 0 2.6mm; padding-inline-start: 6mm; }
  li { margin-bottom: 1mm; }
  code { font-family: 'DejaVu Sans Mono', monospace; font-size: 9pt; background: #F2F0EA; padding: 0.4mm 1.4mm; border-radius: 1.5mm; direction: ltr; display: inline-block; }
  pre { background: #F7F5EF; border: 0.4mm solid #E6E1D5; border-radius: 2mm; padding: 2.4mm 3.2mm; margin: 0 0 2.4mm; page-break-inside: avoid; }
  pre code { background: none; padding: 0; font-size: 9pt; line-height: 1.7; }
  table { width: 100%; border-collapse: collapse; margin: 0 0 3.2mm; font-size: 9pt; page-break-inside: avoid; }
  th { background: #0E8F84; color: #fff; font-weight: 700; text-align: right; padding: 1.55mm 2.4mm; }
  td { border-bottom: 0.3mm solid #E6E1D5; padding: 1.45mm 2.4mm; vertical-align: top; line-height: 1.6; }
  tr:nth-child(even) td { background: #FAF8F3; }
  strong { color: #0C1C35; }
  .keep { break-inside: avoid; page-break-inside: avoid; }
  hr { border: none; border-top: 0.4mm solid #E6E1D5; margin: 5mm 0; }
</style>
</head>
<body>${toHtml(md)}</body>
</html>`

const htmlPath = path.join(ROOT, '.guide.html')
fs.writeFileSync(htmlPath, html, 'utf8')

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const page = await browser.newPage()
await page.goto('file://' + htmlPath, { waitUntil: 'load' })
await page.waitForTimeout(700)
const out = path.join(ROOT, 'lazem-guide.pdf')
await page.pdf({ path: out, format: 'A4', printBackground: true, displayHeaderFooter: true,
  headerTemplate: '<div></div>',
  footerTemplate: '<div style="width:100%;font-family:sans-serif;font-size:8px;color:#8A8F98;padding:0 14mm;display:flex;justify-content:space-between"><span>لازم · دليل قصير للجنة التحكيم</span><span class="pageNumber"></span></div>',
})
await browser.close()
fs.unlinkSync(htmlPath)
console.log('✓ PDF:', out, Math.round(fs.statSync(out).size / 1024) + 'KB')
