// Finds every exchange in Coingecko's ticker data that quotes USDT against a local currency,
// and writes data/local-exchanges.json. Run: node --env-file=.env scripts/scan-exchanges.mjs
import { writeFileSync, mkdirSync } from 'node:fs'

const KEY = process.env.COINGECKO_API_KEY
if (!KEY) throw new Error('Set COINGECKO_API_KEY in .env')
const BASE = 'https://pro-api.coingecko.com/api/v3'
const cg = async (path) => {
  const r = await fetch(BASE + path, { headers: { 'x-cg-pro-api-key': KEY, accept: 'application/json' } })
  if (!r.ok) throw new Error(`${r.status} ${path}`)
  return r.json()
}

// Targets that are not a local currency.
const SKIP = new Set(['USD', 'USDT', 'USDC', 'DAI', 'FDUSD', 'TUSD', 'BUSD', 'USDE', 'PYUSD', 'USD1', 'USDS', 'BTC', 'ETH', 'BNB', 'SOL', 'XRP'])

const supported = new Set((await cg('/simple/supported_vs_currencies')).map((c) => c.toUpperCase()))
const byCurrency = {}
let pages = 0
let tickers = 0
for (let page = 1; page <= 120; page++) {
  const d = await cg(`/coins/tether/tickers?page=${page}&order=volume_desc&depth=false`)
  if (!d.tickers?.length) break
  pages = page
  for (const t of d.tickers) {
    tickers++
    if (t.base !== 'USDT' || SKIP.has(t.target) || !supported.has(t.target)) continue
    if (t.is_stale || t.is_anomaly) continue
    const list = (byCurrency[t.target] ??= [])
    if (!list.some((e) => e.id === t.market.identifier)) list.push({ id: t.market.identifier, name: t.market.name })
  }
}

const out = {
  scannedAt: new Date().toISOString(),
  source: 'Coingecko API /coins/tether/tickers',
  pages,
  tickers,
  currencies: Object.fromEntries(Object.entries(byCurrency).sort(([a], [b]) => a.localeCompare(b))),
}
mkdirSync('data', { recursive: true })
writeFileSync('data/local-exchanges.json', JSON.stringify(out, null, 2) + '\n')
console.log(`${tickers} tickers on ${pages} pages -> ${Object.keys(byCurrency).length} currencies`)
for (const [c, l] of Object.entries(out.currencies)) console.log(c.padEnd(5), l.map((e) => e.id).join(', '))
