// صور اقتراحات المواطنين: القايمة + نموذج الاقتراح
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()

await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })

await page.goto(BASE + '/suggestions', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/54-suggestions.png` })

// دعم اقتراح
await page.getByRole('button', { name: 'أدعم الاقتراح' }).first().click()
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/55-suggestions-supported.png` })

// نموذج اقتراح جديد
await page.getByRole('button', { name: /اقترح تطوير/ }).click()
await page.waitForTimeout(500)
await page.locator('.sheet input').first().fill('ركن انتظار صغير جنب مركز الشباب')
await page.locator('.sheet input').nth(1).fill('شارع مصدق — الدقي')
await page.locator('.sheet textarea').fill('المنطقة فيها مركز شباب ومدرسة، والأهالي بيقفوا على الرصيف يستنوا الولاد. لو اتحدد ركن انتظار منظم، الشارع هيتظبط.')
await page.waitForTimeout(300)
await page.screenshot({ path: `${OUT}/56-suggestion-form.png` })
console.log('✓ suggestions')
await browser.close()
