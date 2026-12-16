// صور: قسم مفتاح الذكاء الاصطناعي (للموظف) + شاشة الرجوع لمكتبة المعالم
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()

await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'موظف', exact: true }).click()
await page.waitForURL('**/staff', { timeout: 10000 })

await page.goto(BASE + '/settings', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1400)
await page.evaluate(() => {
  const head = Array.from(document.querySelectorAll('.set-group__head')).find((h) => (h.textContent || '').includes('التعرف على المعالم'))
  head?.scrollIntoView({ block: 'center' })
})
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/45-settings-ai.png` })

// شاشة المكتبة (لما التعرف الآلي مش متسطب)
await page.goto(BASE + '/tourist/photo?name=sphinx.jpg&why=library', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1800)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/46-photo-library.png` })
console.log('✓ security shots')
await browser.close()
