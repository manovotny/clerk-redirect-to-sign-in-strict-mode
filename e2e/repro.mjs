// Reproduces the post-sign-in redirect loop from Firegoat run clerk-dev-7b66a6bf.
// A fresh browser context is a "new device", so a password sign-in on a new instance
// hits Client Trust and asks for an email code. Test-mode addresses accept 424242.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)
const BASE = process.env.BASE ?? 'http://localhost:5173'
const short = (u) => decodeURIComponent(u.replace(BASE, ''))

const browser = await chromium.launch()
const page = await (await browser.newContext()).newPage()
const navs = []
page.on('framenavigated', (f) => f === page.mainFrame() && navs.push(f.url()))
// Client-side navigations don't fire framenavigated for hash/pushState in every case, so poll too.
let last = ''
const poll = setInterval(() => {
  const u = page.url()
  if (u !== last) navs.push(u), (last = u)
}, 50)

await page.goto(`${BASE}/feed?strict=${process.env.STRICT ?? 1}&router=${process.env.ROUTER ?? 1}`)
await page.waitForSelector('input[name="identifier"]', { timeout: 30000 })
console.log('1. /feed sent signed-out user to:', short(page.url()))

await page.fill('input[name="identifier"]', env.E2E_EMAIL)
const pw = page.locator('input[name="password"]')
if (!(await pw.isVisible())) await page.click('.cl-formButtonPrimary')
await pw.fill(env.E2E_PASSWORD)
await page.click('.cl-formButtonPrimary')

const code = await page
  .waitForSelector('input[autocomplete="one-time-code"], input[name^="codeInput"]', { timeout: 15000 })
  .catch(() => null)
console.log('2. after password:', short(page.url()), code ? '(code step shown)' : '(no code step)')
if (code) {
  await code.click()
  await page.keyboard.type('424242', { delay: 60 })
}

const landed = await page
  .waitForURL((u) => new URL(u).pathname === '/feed', { timeout: 15000 })
  .then(() => true)
  .catch(() => false)
await page.waitForTimeout(3000)
clearInterval(poll)

console.log('3. final URL:', short(page.url()))
console.log('\nURL sequence:')
for (const u of [...new Set(navs)]) console.log('  ', short(u))
console.log(landed && new URL(page.url()).pathname === '/feed' ? '\nRESULT: landed on /feed (no bug)' : '\nRESULT: did NOT land on /feed (bug reproduced)')
await browser.close()
process.exit(0)
