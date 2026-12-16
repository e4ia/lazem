import { chromium } from 'playwright'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
await p.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(700)
await p.getByRole('button', { name: 'مطوّر', exact: true }).click()
await p.waitForTimeout(1800)
const items = await p.locator('.dev-health__item').allInnerTexts()
console.log(items)
const api = await p.evaluate(async () => {
  const t = localStorage.getItem('lazem.token')
  const r = await fetch('/api/dev/overview', { headers: { Authorization: 'Bearer ' + t } })
  return (await r.json()).health
})
console.log('api demoMode', api.demoMode)
await b.close()
