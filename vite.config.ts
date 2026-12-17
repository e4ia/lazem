import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import legacy from '@vitejs/plugin-legacy'
import { createHash } from 'node:crypto'

// سياسة أمان المحتوى (CSP) بتتضاف لنسخة البناء بس، عشان سكريبتات التطوير (HMR) تفضل شغالة.
// باقة المتصفحات القديمة بتحقن سكريبت صغير inline، فبنحسب بصمته (sha256) وبنسمح بيه بالبصمة
// بدل ما نفتح 'unsafe-inline' للكل.
const cspPlugin = {
  name: 'lazem-csp',
  apply: 'build' as const,
  enforce: 'post' as const,
  transformIndexHtml(html: string) {
    const hashes: string[] = []
    const inline = html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)
    for (const m of inline) {
      const body = m[1].trim()
      if (!body) continue
      hashes.push(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`)
    }
    const scriptSrc = ["'self'", ...hashes].join(' ')
    const meta = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: https://tile.openstreetmap.org; style-src 'self' 'unsafe-inline'; script-src ${scriptSrc}; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'">`
    return html.replace('</head>', `  ${meta}\n  </head>`)
  },
}

export default defineConfig({
  plugins: [
    react(),
    // نفس الكود بيتبني مرتين: نسخة حديثة، ونسخة ES5 + polyfills للمتصفحات والموبايلات القديمة.
    // مش بننزل نسخة React — نفس النسخة بتتحوّل لصيغة أقدم وقت البناء.
    legacy({
      targets: ['defaults', 'not IE 11', 'iOS >= 11', 'Safari >= 11', 'Chrome >= 49', 'Firefox >= 60', 'Edge >= 18', 'Samsung >= 5'],
      modernPolyfills: true,
      renderLegacyChunks: true,
    }),
    cspPlugin,
  ],
  // خادم التطوير بيربط على localhost بس — مش بيتعرض على الشبكة.
  // النشر الحقيقي بيبقى نسخة بناء ورا HTTPS، مش خادم تطوير.
  server: {
    host: '127.0.0.1',
    port: 5173,
    // أي طلب على /api بيروح للسيرفر بتاعنا (منفصل في التطوير)
    proxy: { '/api': 'http://localhost:8787' },
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
})
