// فحص كل بنود القائمة والبحث: بيدوس كل بند ويسجّل المسار اللي وصل له
import { chromium } from 'playwright'
const BASE = 'http://localhost:5173'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const p = await ctx.newPage()
const errors = []
p.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
await p.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(600)
await p.locator('.auth__demo-btns button').first().click()
await p.waitForTimeout(1400)

const items = await p.evaluate(async () => {
  const res = await fetch('/api/bootstrap', { headers: { Authorization: 'Bearer ' + localStorage.getItem('lazem.token') } })
  return res.ok
})

await p.goto(BASE + '/menu', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(900)

// بنجيب كل بند في أقسام MENU_GROUPS بالترتيب
const rows = await p.$$eval('section .list .row', (els) => els.map((el) => el.innerText.replace(/\s+/g, ' ').trim()))
const results = []
for (let i = 0; i < rows.length; i++) {
  await p.goto(BASE + '/menu', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(500)
  const list = await p.$$('section .list .row')
  if (!list[i]) continue
  await list[i].click()
  await p.waitForTimeout(700)
  results.push({ label: rows[i].slice(0, 40), path: new URL(p.url()).pathname })
}
console.log(JSON.stringify(results, null, 1))
await p.goto(BASE + '/menu', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(700)
await p.evaluate(() => document.querySelectorAll('.section')[1]?.scrollIntoView())
await p.waitForTimeout(400)
await p.screenshot({ path: '/downloads/lazem/screenshots/119-menu-real-routes.png' })
console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'NO ERRORS')
await b.close()
