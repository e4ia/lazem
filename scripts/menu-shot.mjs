import { chromium } from 'playwright'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 1400 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const p = await ctx.newPage()
const errors = []
p.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
await p.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(600)
await p.getByRole('button', { name: 'مواطن', exact: true }).click()
await p.waitForTimeout(1600)
await p.goto('http://localhost:5173/menu', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(1200)
// نستنى لحد ما نلاقي أقسام MENU_GROUPS ونصوّرها
const info = await p.evaluate(() => {
  const rows = [...document.querySelectorAll('section .list .row')]
  return rows.map((r) => ({ text: r.innerText.replace(/\s+/g, ' ').trim().slice(0, 34), soon: !!r.querySelector('.chip--soon') }))
})
console.log(JSON.stringify(info.filter((r) => r.soon), null, 1))
await p.evaluate(() => document.querySelectorAll('.section')[1]?.scrollIntoView({ block: 'start' }))
await p.waitForTimeout(500)
await p.screenshot({ path: '/downloads/lazem/screenshots/124-menu-chips-fixed.png' })
await b.close()
console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'NO ERRORS')
