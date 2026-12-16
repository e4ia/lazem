// صور: كود الطالب والمستوى، كود المدرس وكشوف الفصل، ومبادرات بصور قبل/بعد
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })

async function open(role, label, path, shot, scrollTo) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
  const page = await ctx.newPage()
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: label, exact: true }).click()
  await page.waitForURL(`**/${role}`, { timeout: 10000 })
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1400)
  if (scrollTo) {
    await page.evaluate((text) => {
      const el = Array.from(document.querySelectorAll('h2, .section__head h2')).find((h) => (h.textContent || '').includes(text))
      el?.scrollIntoView({ block: 'start' })
    }, scrollTo)
    await page.waitForTimeout(500)
  } else {
    await page.evaluate(() => window.scrollTo(0, 0))
  }
  await page.screenshot({ path: `${OUT}/${shot}.png` })
  await ctx.close()
}

await open('dashboard/student', 'طالب', '/dashboard/student', '60-student-level')
await open('dashboard/teacher', 'مدرس', '/dashboard/teacher', '61-teacher-code', 'فصولي')
await open('home', 'مواطن', '/initiatives', '62-initiatives-photos')
console.log('✓ codes + photos')
await browser.close()
