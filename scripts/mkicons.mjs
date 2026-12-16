import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const svg = readFileSync('/downloads/lazem/public/favicon.svg', 'utf8')
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
async function shot(size, file, bg) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })
  await page.setContent(`<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px;background:${bg}">
    <div style="width:${Math.round(size*0.78)}px;height:${Math.round(size*0.78)}px;display:grid;place-items:center">${svg.replace(/<svg/, '<svg style="width:100%;height:100%"')}</div>
  </body>`)
  await page.waitForTimeout(150)
  await page.screenshot({ path: file, omitBackground: bg === 'transparent' })
  await page.close()
}
await shot(192, '/downloads/lazem/public/icons/notif-192.png', '#FFF8E9')
await shot(72, '/downloads/lazem/public/icons/badge-72.png', '#FFF8E9')
await browser.close()
console.log('icons done')
