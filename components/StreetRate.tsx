'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import bs58 from 'bs58'
import QRCode from 'qrcode'

type Quote = { exchange: string; pair: string; price: number; volumeUsd: number; at: string | null; source: 'coingecko' | 'exchange-public-api' }
type Rate = { currency: string; headline: number; street: number | null; gapPct: number | null; quotes: Quote[]; asOf: string }
type Point = { date: string; headline: number; street: number | null }
type WorldRow = { currency: string; headline: number; street: number; gapPct: number; exchanges: number; volumeUsd: number }
type Holding = { mint: string; symbol: string; name: string; amount: number; valueUsd: number | null; isDollarCoin: boolean; shareOfLiquidityPct: number | null; image: string | null }
type Wallet = { address: string; holdings: Holding[]; unpriced: number; totalUsd: number; dollarCoinsUsd: number; error?: string }

const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const naira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG')
const num = (n: number, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

function Attribution({ extra }: { extra?: string }) {
  return (
    <p className="mt-3 text-xs text-stone-500">
      Data by{' '}
      <a className="underline" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
        Coingecko API
      </a>
      {extra ? `. ${extra}` : ''}
    </p>
  )
}

function Chart({ points }: { points: Point[] }) {
  const W = 720
  const H = 220
  const pad = 8
  const values = points.flatMap((p) => (p.street ? [p.headline, p.street] : [p.headline]))
  if (points.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const x = (i: number) => pad + (i / (points.length - 1)) * (W - pad * 2)
  const y = (v: number) => H - pad - ((v - min) / (max - min || 1)) * (H - pad * 2)
  const line = (pick: (p: Point) => number | null) =>
    points
      .map((p, i) => [i, pick(p)] as const)
      .filter(([, v]) => v !== null)
      .map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(v as number).toFixed(1)}`)
      .join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Naira per dollar over 90 days: exchange rate against the headline price">
      <path d={line((p) => p.street)} fill="none" stroke="#15803d" strokeWidth="2.5" />
      <path d={line((p) => p.headline)} fill="none" stroke="#a8a29e" strokeWidth="2.5" />
    </svg>
  )
}

export default function StreetRate() {
  const [rate, setRate] = useState<Rate | null>(null)
  const [points, setPoints] = useState<Point[]>([])
  const [streetSource, setStreetSource] = useState<string | null>(null)
  const [rows, setRows] = useState<WorldRow[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)

  const [dollars, setDollars] = useState('500')
  const [address, setAddress] = useState('')
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [walletBusy, setWalletBusy] = useState(false)

  const [askNaira, setAskNaira] = useState('150000')
  const [payTo, setPayTo] = useState('')
  const [request, setRequest] = useState<{ url: string; qr: string; reference: string; usdc: number; recipient: string } | null>(null)
  const [paid, setPaid] = useState<{ signature: string; failed: boolean; receivedUsdc: number; enough: boolean } | null>(null)
  const poll = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const [r, h, w] = await Promise.all([
          fetch('/api/rates?currency=NGN').then((x) => x.json()),
          fetch('/api/history?currency=NGN').then((x) => x.json()),
          fetch('/api/world').then((x) => x.json()),
        ])
        if (r.error) throw new Error(r.error)
        setRate(r)
        setPoints(h.points ?? [])
        setStreetSource(h.streetSource ?? null)
        setRows(w.rows ?? [])
      } catch (e) {
        setLoadError((e as Error).message)
      }
    }
    load()
  }, [])

  const street = rate?.street ?? null
  const headline = rate?.headline ?? null
  const usd = Number(dollars) || 0

  const gapHistory = useMemo(() => {
    const g = points.filter((p) => p.street).map((p) => ((p.street as number) / p.headline - 1) * 100)
    if (!g.length) return null
    const sorted = [...g].sort((a, b) => a - b)
    return { min: sorted[0], max: sorted[sorted.length - 1], median: sorted[Math.floor(sorted.length / 2)], days: g.length }
  }, [points])

  const checkWallet = useCallback(async () => {
    setWalletBusy(true)
    setWallet(null)
    try {
      const d = await fetch(`/api/wallet?address=${encodeURIComponent(address.trim())}&currency=NGN`).then((x) => x.json())
      setWallet(d)
    } catch (e) {
      setWallet({ error: (e as Error).message } as Wallet)
    } finally {
      setWalletBusy(false)
    }
  }, [address])

  const validPayTo = useMemo(() => {
    try {
      return bs58.decode(payTo.trim()).length === 32
    } catch {
      return false
    }
  }, [payTo])

  const makeRequest = useCallback(async () => {
    if (!street) return
    const amountNaira = Number(askNaira) || 0
    if (amountNaira <= 0 || !validPayTo) return
    const usdc = Math.ceil((amountNaira / street) * 100) / 100
    const reference = bs58.encode(crypto.getRandomValues(new Uint8Array(32)))
    const url =
      `solana:${payTo.trim()}?amount=${usdc}&spl-token=${USDC_MINT}&reference=${reference}` +
      `&label=${encodeURIComponent('Street Rate')}&message=${encodeURIComponent(`${naira(amountNaira)} at ${num(street)} per dollar`)}`
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 240 })
    setPaid(null)
    setRequest({ url, qr, reference, usdc, recipient: payTo.trim() })
  }, [askNaira, payTo, street, validPayTo])

  useEffect(() => {
    if (poll.current) clearInterval(poll.current)
    if (!request || paid) return
    poll.current = setInterval(async () => {
      try {
        const d = await fetch(`/api/payment?reference=${request.reference}&recipient=${request.recipient}&amount=${request.usdc}`).then((x) => x.json())
        if (d.payment) setPaid(d.payment)
      } catch {
        /* keep waiting */
      }
    }, 5000)
    return () => {
      if (poll.current) clearInterval(poll.current)
    }
  }, [request, paid])

  if (loadError) return <main className="mx-auto max-w-3xl p-8 text-red-700">Could not load rates: {loadError}</main>
  if (!rate) return <main className="mx-auto max-w-3xl p-8 text-stone-500">Loading today&apos;s rates…</main>
  if (!street || !headline)
    return (
      <main className="mx-auto max-w-3xl p-8 text-stone-700">
        No Nigerian exchange quote is available from Coingecko right now, so there is no exchange rate to show. Try again in a few minutes.
      </main>
    )

  const gap = rate.gapPct ?? 0
  const walletStreet = wallet && !wallet.error ? wallet.totalUsd * street : 0
  const walletHeadline = wallet && !wallet.error ? wallet.totalUsd * headline : 0
  const askUsdcHeadline = (Number(askNaira) || 0) / headline

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 text-stone-900">
      <header className="flex items-baseline justify-between">
        <p className="text-lg font-semibold tracking-tight">Street Rate</p>
        <p className="text-xs text-stone-500">Naira · {new Date(rate.asOf).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
      </header>

      <section className="mt-10">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Your dollar is listed at {naira(headline)}.
          <br />
          <span className="text-green-700">It sells for {naira(street)}.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-stone-600">
          The naira price listed for USDC and USDT is not the price Nigerian exchanges trade them at. Today the gap is{' '}
          <strong className="text-stone-900">{num(Math.abs(gap), 1)}%</strong>
          {gap > 0 ? ' in your favour if you sell, and against you if you price your work at the listed rate.' : '.'}
        </p>
      </section>

      <section className="mt-10 rounded-2xl border border-stone-200 p-6">
        <label className="text-sm font-medium" htmlFor="usd">
          I am being paid (USDC or USDT)
        </label>
        <input
          id="usd"
          inputMode="decimal"
          value={dollars}
          onChange={(e) => setDollars(e.target.value)}
          className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 text-2xl font-semibold outline-none focus:border-stone-900"
        />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-stone-100 p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">At the listed price</p>
            <p className="mt-1 text-2xl font-semibold">{naira(usd * headline)}</p>
            <p className="text-xs text-stone-500">{num(headline)} per dollar</p>
          </div>
          <div className="rounded-xl bg-green-50 p-4">
            <p className="text-xs uppercase tracking-wide text-green-800">On Nigerian exchanges</p>
            <p className="mt-1 text-2xl font-semibold text-green-800">{naira(usd * street)}</p>
            <p className="text-xs text-green-800">{num(street)} per dollar</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-stone-700">
          Difference: <strong>{naira(Math.abs(usd * (street - headline)))}</strong>
        </p>
        <Attribution extra="Listed price: /simple/price. Exchange rate: Luno USDT/NGN from /exchanges/luno/tickers." />
      </section>

      <section className="mt-8 rounded-2xl border border-stone-200 p-6">
        <h2 className="text-lg font-semibold">What is my wallet worth in naira?</h2>
        <p className="mt-1 text-sm text-stone-600">Paste a Solana address. Nothing to connect or sign.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            aria-label="Solana wallet address"
            placeholder="Solana wallet address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-4 py-3 font-mono text-sm outline-none focus:border-stone-900"
          />
          <button onClick={checkWallet} disabled={walletBusy || !address.trim()} className="rounded-xl bg-stone-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-40">
            {walletBusy ? 'Reading…' : 'Check'}
          </button>
        </div>
        {wallet?.error && <p className="mt-3 text-sm text-red-700">{wallet.error}</p>}
        {wallet && !wallet.error && (
          <div className="mt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-stone-100 p-4">
                <p className="text-xs uppercase tracking-wide text-stone-500">Wallet apps would show</p>
                <p className="mt-1 text-2xl font-semibold">{naira(walletHeadline)}</p>
              </div>
              <div className="rounded-xl bg-green-50 p-4">
                <p className="text-xs uppercase tracking-wide text-green-800">Sold on a Nigerian exchange</p>
                <p className="mt-1 text-2xl font-semibold text-green-800">{naira(walletStreet)}</p>
              </div>
            </div>
            <table className="mt-4 w-full text-sm">
              <tbody>
                {wallet.holdings.map((h) => (
                  <tr key={h.mint} className="border-t border-stone-200">
                    <td className="py-2 font-medium">{h.symbol}</td>
                    <td className="py-2 text-stone-500">{num(h.amount, h.amount < 1 ? 4 : 2)}</td>
                    <td className="py-2 text-right">{naira((h.valueUsd ?? 0) * street)}</td>
                    <td className="py-2 pl-3 text-xs text-amber-700">
                      {!h.isDollarCoin && h.shareOfLiquidityPct !== null && h.shareOfLiquidityPct > 1 ? `${num(h.shareOfLiquidityPct, 1)}% of this token's liquidity: expect less` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {wallet.holdings.length === 0 && <p className="mt-3 text-sm text-stone-600">No priced tokens in this wallet.</p>}
            {wallet.unpriced > 0 && <p className="mt-2 text-xs text-stone-500">{wallet.unpriced} token(s) have no pool on Coingecko and are left out.</p>}
            <Attribution extra="Token prices and liquidity: /onchain/networks/solana/tokens/multi. Balances: Solana mainnet." />
          </div>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-stone-200 p-6">
        <h2 className="text-lg font-semibold">Ask for naira, get paid in USDC</h2>
        <p className="mt-1 text-sm text-stone-600">Type what you want in naira. The request asks for the USDC that really comes to that much.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
          <input aria-label="Amount in naira" inputMode="numeric" value={askNaira} onChange={(e) => setAskNaira(e.target.value)} className="rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-900" />
          <input aria-label="Your Solana address" placeholder="Your Solana address" value={payTo} onChange={(e) => setPayTo(e.target.value)} className="rounded-xl border border-stone-300 px-4 py-3 font-mono text-sm outline-none focus:border-stone-900" />
          <button onClick={makeRequest} disabled={!validPayTo} className="rounded-xl bg-green-700 px-5 py-3 text-sm font-medium text-white disabled:opacity-40">
            Make request
          </button>
        </div>
        {payTo.trim() && !validPayTo && <p className="mt-2 text-sm text-red-700">That is not a Solana wallet address.</p>}
        <p className="mt-3 text-sm text-stone-700">
          {naira(Number(askNaira) || 0)} = <strong>{num((Number(askNaira) || 0) / street)} USDC</strong> at the exchange rate. At the listed price you would have asked for {num(askUsdcHeadline)} USDC.
        </p>
        {request && (
          <div className="mt-5 flex flex-col items-start gap-4 sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={request.qr} alt="Solana Pay request QR code" width={200} height={200} className="rounded-xl border border-stone-200" />
            <div className="min-w-0 text-sm">
              <p>
                Request for <strong>{num(request.usdc)} USDC</strong>. Scan with a Solana wallet, or send this link:
              </p>
              <p className="mt-2 break-all rounded-lg bg-stone-100 p-3 font-mono text-xs">{request.url}</p>
              <p className="mt-3">
                {paid ? (
                  paid.failed ? (
                    <span className="text-red-700">A payment was sent but failed on chain.</span>
                  ) : (
                    <a className={`font-medium underline ${paid.enough ? 'text-green-700' : 'text-amber-700'}`} href={`https://solscan.io/tx/${paid.signature}`} target="_blank" rel="noreferrer">
                      {paid.enough ? `Paid: ${num(paid.receivedUsdc)} USDC received. See it on Solana` : `Only ${num(paid.receivedUsdc)} USDC arrived, not ${num(request.usdc)}. See it on Solana`}
                    </a>
                  )
                ) : (
                  <span className="text-stone-500">Waiting for the payment on Solana…</span>
                )}
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-stone-200 p-6">
        <h2 className="text-lg font-semibold">The last 90 days</h2>
        {gapHistory && (
          <p className="mt-1 text-sm text-stone-600">
            The gap ran from {num(gapHistory.min, 1)}% to {num(gapHistory.max, 1)}%, and was {num(gapHistory.median, 1)}% on a typical day.
          </p>
        )}
        <div className="mt-4">
          <Chart points={points} />
        </div>
        <p className="mt-2 flex gap-5 text-xs text-stone-600">
          <span>
            <span className="mr-1 inline-block h-2 w-4 rounded bg-green-700 align-middle" /> Exchange rate
          </span>
          <span>
            <span className="mr-1 inline-block h-2 w-4 rounded bg-stone-400 align-middle" /> Listed price
          </span>
        </p>
        <Attribution extra={`Listed price history: /coins/tether/market_chart.${streetSource ? ` Exchange line: ${streetSource}.` : ''}`} />
      </section>

      <section className="mt-8 rounded-2xl border border-stone-200 p-6">
        <h2 className="text-lg font-semibold">Where today&apos;s number comes from</h2>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-stone-500">
              <th className="py-1 font-normal">Exchange</th>
              <th className="py-1 font-normal">Naira per USDT</th>
              <th className="py-1 font-normal">Source</th>
            </tr>
          </thead>
          <tbody>
            {rate.quotes.map((q) => (
              <tr key={q.exchange} className="border-t border-stone-200">
                <td className="py-2 font-medium">{q.exchange}</td>
                <td className="py-2">{num(q.price)}</td>
                <td className="py-2 text-stone-600">{q.source === 'coingecko' ? 'Coingecko API exchange tickers' : "The exchange's own public API (not Coingecko), shown as a second opinion"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Attribution />
      </section>

      <section className="mt-8 rounded-2xl border border-stone-200 p-6">
        <h2 className="text-lg font-semibold">It is not only the naira</h2>
        <p className="mt-1 text-sm text-stone-600">The listed price against what exchanges in each country quote for USDT, for every currency where Coingecko lists a USDT pair on a local exchange.</p>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-stone-500">
              <th className="py-1 font-normal">Currency</th>
              <th className="py-1 font-normal">Listed</th>
              <th className="py-1 font-normal">Exchanges</th>
              <th className="py-1 font-normal">Gap</th>
              <th className="py-1 font-normal">Quoted by</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.currency} className="border-t border-stone-200">
                <td className="py-2 font-medium">{r.currency}</td>
                <td className="py-2">{num(r.headline, r.headline < 10 ? 4 : 2)}</td>
                <td className="py-2">{num(r.street, r.street < 10 ? 4 : 2)}</td>
                <td className={`py-2 font-medium ${Math.abs(r.gapPct) >= 2 ? 'text-green-700' : 'text-stone-500'}`}>
                  {r.gapPct > 0 ? '+' : ''}
                  {num(r.gapPct, 1)}%
                </td>
                <td className="py-2 text-stone-600">
                  {r.exchanges} exchange{r.exchanges === 1 ? '' : 's'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Attribution extra="Listed: /simple/price. Exchanges: /exchanges/{id}/tickers, volume-weighted." />
      </section>

      <footer className="mt-10 pb-10 text-xs text-stone-500">
        Street Rate reads public data and never holds money. Rates move; check the exchange before you sell.
      </footer>
    </main>
  )
}
