// Same flow from a device Clerk already trusts, so no Client Trust code step appears.
// Shows the bad redirect_url comes from <RedirectToSignIn> under StrictMode, not from Client Trust.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)
const BASE = process.env.BASE ?? 'http://localhost:5173'
const short = (u) => decodeURIComponent(u.replace(BASE, ''))
const browser = await chromium.launch()
const page = await (await browser.newContext()).newPage()

async function signIn(query) {
  await page.goto(`${BASE}/feed?${query}`)
  await page.waitForSelector('input[name="identifier"]', { timeout: 30000 })
  await page.fill('input[name="identifier"]', env.E2E_EMAIL)
  const pw = page.locator('input[name="password"]')
  if (!(await pw.isVisible())) await page.click('.cl-formButtonPrimary')
  await pw.fill(env.E2E_PASSWORD)
  await page.click('.cl-formButtonPrimary')
  const code = await page
    .waitForSelector('input[autocomplete="one-time-code"], input[name^="codeInput"]', { timeout: 8000 })
    .catch(() => null)
  if (code) {
    await code.click()
    await page.keyboard.type('424242', { delay: 60 })
  }
  await page.waitForTimeout(6000)
  return { codeStep: !!code, final: short(page.url()) }
}

// 1. Trust this device: sign in once without StrictMode, then sign out.
console.log('warm-up (strict=0):', await signIn('strict=0&router=1'))
await page.evaluate(() => window.Clerk.signOut())
await page.waitForTimeout(2000)
// 2. Sign in again from the now-trusted device, with StrictMode on.
const r = await signIn('strict=1&router=1')
console.log('known device (strict=1):', r)
console.log(new URL(BASE + r.final).pathname === '/feed' ? 'RESULT: landed on /feed' : 'RESULT: did NOT land on /feed')
await browser.close()
