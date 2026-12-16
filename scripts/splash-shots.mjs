// صور حركة السبلاش: أول تشغيل (كاملة) وبعدها التشغيل المختصر مع «تخطي»
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })

// أول تشغيل: مفيش علامة seenSplash
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()
await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.evaluate(() => localStorage.clear())
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(420)
await page.screenshot({ path: `${OUT}/30-splash-petals.png` })
await page.waitForTimeout(560) // ~980ms: النقطة الذهبية والاسم
await page.screenshot({ path: `${OUT}/31-splash-word.png` })
await page.waitForTimeout(700) // ~1680ms: شريط التحميل
await page.screenshot({ path: `${OUT}/32-splash-bar.png` })
console.log('✓ أول تشغيل (كاملة)')
await ctx.close()

// تشغيل تاني: seenSplash موجود → مختصرة + «تخطي»
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const p2 = await ctx2.newPage()
await p2.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await p2.evaluate(() => localStorage.setItem('lazem.seenSplash', '1'))
await p2.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await p2.waitForTimeout(1150)
await p2.screenshot({ path: `${OUT}/33-splash-skip.png` })
console.log('✓ تشغيل تاني (مختصرة + تخطي)')
await ctx2.close()
await browser.close()
