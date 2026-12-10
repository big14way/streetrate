// The two rates: Coingecko's headline price for a dollar stablecoin in a local currency,
// and what exchanges in that country quote for the same coin.
import 'server-only'
import { cg, cachedJson, withLimit } from './coingecko'
import exchangeMap from '@/data/local-exchanges.json'

export type Quote = {
  exchange: string
  exchangeId: string
  pair: string
  price: number
  volumeUsd: number
  spreadPct: number | null
  at: string | null
  source: 'coingecko' | 'exchange-public-api'
}

export type RateView = {
  currency: string
  headline: number // Coingecko simple price, USDT in this currency
  street: number | null // volume-weighted across local exchange quotes
  gapPct: number | null // street above (+) or below (-) the headline
  quotes: Quote[]
  asOf: string
}

type Ticker = {
  base: string
  target: string
  last: number
  bid_ask_spread_percentage: number | null
  converted_volume?: { usd?: number }
  last_traded_at?: string
  is_stale?: boolean
  is_anomaly?: boolean
  market: { name: string; identifier: string }
}

const map = exchangeMap as { scannedAt: string; currencies: Record<string, { id: string; name: string }[]> }

export const currencies = Object.keys(map.currencies)
export const exchangeScanDate = map.scannedAt

export async function headlineAll(): Promise<Record<string, number>> {
  const vs = currencies.map((c) => c.toLowerCase()).join(',')
  const d = await cg<{ tether: Record<string, number> }>(`/simple/price?ids=tether&vs_currencies=${vs}`, 60)
  return d.tether
}

async function exchangeQuotes(currency: string): Promise<Quote[]> {
  const exchanges = map.currencies[currency] ?? []
  const all = await Promise.all(
    exchanges.map(async (ex): Promise<Quote[]> => {
      try {
        // 100 tickers a page; large exchanges list USDT against more pairs than that.
        const tickers: Ticker[] = []
        for (let page = 1; page <= 4; page++) {
          const d = await cg<{ tickers: Ticker[] }>(`/exchanges/${ex.id}/tickers?coin_ids=tether&page=${page}`, 60)
          tickers.push(...d.tickers)
          if (d.tickers.length < 100) break
        }
        return tickers
          .filter((t) => t.base === 'USDT' && t.target === currency && !t.is_stale && !t.is_anomaly && t.last > 0)
          .map((t) => ({
            exchange: t.market.name,
            exchangeId: t.market.identifier,
            pair: `USDT/${currency}`,
            price: t.last,
            volumeUsd: t.converted_volume?.usd ?? 0,
            spreadPct: t.bid_ask_spread_percentage,
            at: t.last_traded_at ?? null,
            source: 'coingecko' as const,
          }))
      } catch {
        return []
      }
    }),
  )
  return all.flat()
}

// Nigerian venues that are not in Coingecko's data. Shown labelled, as second opinions; never part of the rate.
async function quidaxQuote(): Promise<Quote[]> {
  try {
    const d = await cachedJson<{ data: { at: number; ticker: { last: string; vol: string } } }>('https://app.quidax.io/api/v1/markets/tickers/usdtngn', 60)
    const price = Number(d.data.ticker.last)
    if (!(price > 0)) return []
    return [{ exchange: 'Quidax', exchangeId: 'quidax', pair: 'USDT/NGN', price, volumeUsd: Number(d.data.ticker.vol) || 0, spreadPct: null, at: new Date(d.data.at * 1000).toISOString(), source: 'exchange-public-api' }]
  } catch {
    return []
  }
}

// Bybit P2P: the middle price of the ten best offers to buy USDT for naira, which is what a seller would be paid.
async function bybitP2pQuote(): Promise<Quote[]> {
  try {
    const d = await cachedJson<{ result?: { items?: { price: string }[] } }>('https://api2.bybit.com/fiat/otc/item/online', 120, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'user-agent': 'streetrate (+https://github.com/big14way/streetrate)' },
      body: JSON.stringify({ userId: '', tokenId: 'USDT', currencyId: 'NGN', payment: [], side: '0', size: '10', page: '1', amount: '', authMaker: false, canTrade: false }),
    }, 25_000)
    const prices = (d.result?.items ?? []).map((x) => Number(x.price)).filter((x) => x > 0).sort((a, b) => a - b)
    if (prices.length < 3) return []
    const mid = prices.length % 2 ? prices[(prices.length - 1) / 2] : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
    return [{ exchange: 'Bybit P2P', exchangeId: 'bybit-p2p', pair: 'USDT/NGN', price: mid, volumeUsd: 0, spreadPct: null, at: new Date().toISOString(), source: 'exchange-public-api' }]
  } catch {
    return []
  }
}

async function extraQuotes(currency: string): Promise<Quote[]> {
  if (currency !== 'NGN') return []
  // Bybit's listings can take several seconds; the rate does not wait for them.
  const [a, b] = await Promise.all([withLimit(quidaxQuote(), 4_000, []), withLimit(bybitP2pQuote(), 2_500, [])])
  return [...a, ...b]
}

function weighted(quotes: Quote[]): number | null {
  if (!quotes.length) return null
  const vol = quotes.reduce((s, q) => s + q.volumeUsd, 0)
  if (vol <= 0) return quotes.reduce((s, q) => s + q.price, 0) / quotes.length
  return quotes.reduce((s, q) => s + q.price * q.volumeUsd, 0) / vol
}

// Finish loading the slow second-opinion quote; called after a response has been sent.
export async function warmExtraQuotes(currency: string): Promise<void> {
  if (currency.toUpperCase() === 'NGN') await bybitP2pQuote()
}

export async function rateFor(currency: string): Promise<RateView> {
  const cur = currency.toUpperCase()
  if (!map.currencies[cur]) throw new Error(`No local exchange quotes found for ${cur}`)
  const [head, cgQuotes, extra] = await Promise.all([headlineAll(), exchangeQuotes(cur), extraQuotes(cur)])
  const headline = head[cur.toLowerCase()]
  // The street rate is computed from Coingecko's exchange data only; extra quotes are shown beside it.
  const street = weighted(cgQuotes)
  return {
    currency: cur,
    headline,
    street,
    gapPct: street && headline ? (street / headline - 1) * 100 : null,
    quotes: [...cgQuotes.sort((a, b) => b.volumeUsd - a.volumeUsd), ...extra],
    asOf: new Date().toISOString(),
  }
}

export type WorldRow = { currency: string; headline: number; street: number; gapPct: number; exchanges: number; volumeUsd: number }

export async function world(): Promise<WorldRow[]> {
  const head = await headlineAll()
  const rows = await Promise.all(
    currencies.map(async (cur): Promise<WorldRow | null> => {
      const quotes = await exchangeQuotes(cur)
      const street = weighted(quotes)
      const headline = head[cur.toLowerCase()]
      if (!street || !headline) return null
      return {
        currency: cur,
        headline,
        street,
        gapPct: (street / headline - 1) * 100,
        exchanges: new Set(quotes.map((q) => q.exchangeId)).size,
        volumeUsd: quotes.reduce((s, q) => s + q.volumeUsd, 0),
      }
    }),
  )
  return rows.filter((r): r is WorldRow => r !== null).sort((a, b) => Math.abs(b.gapPct) - Math.abs(a.gapPct))
}

export type HistoryPoint = { date: string; headline: number; street: number | null }

// Headline history is Coingecko's. Per-exchange history is not in the API, so the street line for the
// naira comes from Quidax's public daily candles and is labelled that way in the UI.
export async function history(currency: string, days = 90): Promise<{ points: HistoryPoint[]; streetSource: string | null }> {
  const cur = currency.toUpperCase()
  const chart = await cg<{ prices: [number, number][] }>(
    `/coins/tether/market_chart?vs_currency=${cur.toLowerCase()}&days=${days}&interval=daily`,
    3600,
  )
  const street = new Map<string, number>()
  let streetSource: string | null = null
  if (cur === 'NGN') {
    try {
      const k = await cachedJson<{ data: number[][] }>(`https://app.quidax.io/api/v1/markets/usdtngn/k?period=1440&limit=${days + 5}`, 3600)
      for (const row of k.data) street.set(new Date(row[0] * 1000).toISOString().slice(0, 10), Number(row[4]))
      streetSource = 'Quidax daily close (public API, not Coingecko data)'
    } catch {
      /* chart shows the headline line only */
    }
  }
  const seen = new Set<string>()
  const points: HistoryPoint[] = []
  for (const [t, p] of chart.prices) {
    const date = new Date(t).toISOString().slice(0, 10)
    if (seen.has(date)) continue
    seen.add(date)
    points.push({ date, headline: p, street: street.get(date) ?? null })
  }
  return { points, streetSource }
}
