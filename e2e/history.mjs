// Counts history entries after a signed-out user clicks into /feed and gets redirected to /login.
import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://localhost:5173'
const short = (u) => decodeURIComponent(u.replace(BASE, '')).slice(0, 90)
const browser = await chromium.launch()
const page = await (await browser.newContext()).newPage()

await page.goto(`${BASE}/?strict=1&router=1`)
await page.waitForSelector('a[href="/feed"]')
const before = await page.evaluate(() => history.length)
await page.click('a[href="/feed"]')
await page.waitForSelector('input[name="identifier"]', { timeout: 30000 })
await page.waitForTimeout(2000)
const after = await page.evaluate(() => history.length)
console.log(`history entries added by clicking Feed: ${after - before} (now at ${short(page.url())})`)

for (let i = 1; i <= 2; i++) {
  await page.goBack().catch(() => {})
  await page.waitForTimeout(2000)
  console.log(`Back #${i} -> ${short(page.url())}`)
}
await browser.close()
