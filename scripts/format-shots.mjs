// صورة تثبت كل أنواع التنسيق في رسالة مستلمة من الدعم
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const API = 'http://localhost:8787/api'
const OUT = '/downloads/lazem/screenshots'

const sup = await (await fetch(API + '/auth/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'support' }) })).json()
const list = await (await fetch(API + '/support', { headers: { Authorization: 'Bearer ' + sup.token } })).json()
const ticket = list.items.find((t) => t.subject.includes('تحويل النقاط')) ?? list.items[0]

const text = [
  '## كل أنواع التنسيق',
  '**عريض** و*مائل* و***عريض مائل*** و__تحته خط__ و~~مشطوب~~',
  '> اقتباس: أقل مبلغ 300 نقطة = 10 جنيه',
  '- بند أول',
  '- بند تاني فيه `code` صغير',
  '```',
  'console.log("كود")',
  '```',
  'رابط بنص مخفي: [صفحة الأسعار](https://example.com/prices)',
  '||ده نص مخفي لحد ما تدوس عليه||',
  '-# نص صغير في الآخر',
].join('\n')

await fetch(`${API}/support/${ticket.id}/reply`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sup.token },
  body: JSON.stringify({ text }),
})

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()
await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(700)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForTimeout(1200)
await page.goto(BASE + '/support', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1400)
await page.locator('.ticket__head').first().click()
await page.waitForTimeout(800)
// ننزل لآخر رسالة في المحادثة
await page.evaluate(() => {
  const box = document.querySelector('.ticket__thread')
  if (box) box.scrollTop = box.scrollHeight
  window.scrollTo(0, 700)
})
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/85-support-formatting.png` })
await ctx.close()
await browser.close()
console.log('done')
