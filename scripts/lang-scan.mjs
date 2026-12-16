// فحص الترجمة: بيدور على أي نص عربي فاضل في الواجهة لما اللغة إنجليزي أو فرنسي.
import { chromium } from 'playwright'
const BASE = 'http://localhost:5173'
const SCREENS = ['/home', '/report', '/reports', '/wallet', '/menu', '/settings', '/notifications', '/search?q=water', '/updates', '/support', '/account/security', '/ration', '/bills', '/suggestions', '/initiatives', '/family', '/profile', '/verify', '/settings/devices', '/tourist', '/coming/privacy', '/soon/privacy']
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })

for (const lang of ['en', 'fr']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB' })
  const page = await ctx.newPage()
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(500)
  await page.getByRole('button', { name: 'مواطن', exact: true }).click()
  await page.waitForTimeout(1000)
  // نغيّر اللغة من localStorage + إعادة تحميل
  await page.evaluate((l) => localStorage.setItem('lazem.ui.lang', l), lang)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(900)
  console.log(`\n=== ${lang} ===`)
  for (const path of SCREENS) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(600)
    const found = await page.evaluate(() => {
      const out = []
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      let n
      while ((n = walk.nextNode())) {
        const t = n.textContent.trim()
        if (/[\u0600-\u06FF]/.test(t) && t.length < 120) out.push(t)
      }
      return [...new Set(out)]
    })
    if (found.length) console.log(path, '→', found.slice(0, 12).join(' | '))
  }
  await ctx.close()
}
await browser.close()
