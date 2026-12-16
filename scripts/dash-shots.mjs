// صور لوحات الأدوار — بيدخل بدور تجريبي ويصوّر اللوحة
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })

const roles = [
  ['police', '20-dash-police'],
  ['teacher', '21-dash-teacher'],
  ['student', '22-dash-student'],
  ['tourist', '23-dash-tourist'],
  ['staff', '24-dash-staff'],
]

for (const [role, name] of roles) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
  const page = await ctx.newPage()
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(500)
  const label = { police: 'شرطي', teacher: 'مدرس', student: 'طالب', tourist: 'سائح', staff: 'موظف' }[role]
  await page.getByRole('button', { name: label, exact: true }).click()
  await page.waitForURL(role === 'staff' ? '**/staff' : '**/dashboard/**', { timeout: 10000 })
  await page.waitForTimeout(1100)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `${OUT}/${name}.png` })
  await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true })
  console.log('✓', name, page.url())
  await ctx.close()
}
await browser.close()
