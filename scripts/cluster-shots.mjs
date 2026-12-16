import { chromium } from 'playwright'
const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const errors = []
async function open(role, viewport = { width: 390, height: 844 }, scale = 2) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: scale, locale: 'ar-EG' })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await p.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(500)
  await p.getByRole('button', { name: role, exact: true }).click()
  await p.waitForTimeout(1600)
  return { p, ctx }
}
{
  const { p, ctx } = await open('موظف')
  await p.goto(BASE + '/staff', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `${OUT}/120-staff-cluster.png` })
  await ctx.close()
}
{
  const { p, ctx } = await open('مواطن')
  await p.goto(BASE + '/home', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1500)
  await p.evaluate(() => document.querySelector('.area-card')?.scrollIntoView({ block: 'center' }))
  await p.waitForTimeout(700)
  await p.screenshot({ path: `${OUT}/122-area-stats.png` })
  await ctx.close()
}
{
  const { p, ctx } = await open('موظف', { width: 1280, height: 900 }, 1)
  await p.goto(BASE + '/staff', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `${OUT}/123-desktop-staff.png` })
  await ctx.close()
}
await b.close()
console.log(errors.length ? 'ERRORS: ' + errors.slice(0, 6).join(' | ') : 'NO ERRORS')
