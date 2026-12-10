'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import bs58 from 'bs58'
import QRCode from 'qrcode'
import { ArrowRight, ArrowUpRight, LayoutGrid } from 'lucide-react'
import { useData, type Point } from './data'
import { Attribution, CardTag, Container, Reveal, Section, SectionHead, StatusTag } from './ui'
import { naira, num, pct } from '@/lib/format'

const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const EXAMPLE_WALLET = 'vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg'

type Holding = { mint: string; symbol: string; name: string; amount: number; valueUsd: number | null; isDollarCoin: boolean; shareOfLiquidityPct: number | null }
type Wallet = { holdings: Holding[]; unpriced: number; totalUsd: number; error?: string }
type Paid = { signature: string; failed: boolean; receivedUsdc: number; enough: boolean }

const isAddress = (s: string) => {
  try {
    return bs58.decode(s.trim()).length === 32
  } catch {
    return false
  }
}

function Corner({ href }: { href: string }) {
  return (
    <a href={href} aria-label="Jump to this tool" className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[rgba(138,169,255,0.4)] hover:text-ink">
      <ArrowUpRight size={15} />
    </a>
  )
}

/* A. Ask for naira: a Solana Pay request for the USDC that really comes to that much. */
function RequestCard() {
  const { rate } = useData()
  const street = rate?.street ?? null
  const headline = rate?.headline ?? null
  const [askNaira, setAskNaira] = useState('150000')
  const [payTo, setPayTo] = useState('')
  const [request, setRequest] = useState<{ url: string; qr: string; reference: string; usdc: number; recipient: string; naira: number } | null>(null)
  const [paid, setPaid] = useState<Paid | null>(null)
  const poll = useRef<ReturnType<typeof setInterval> | null>(null)

  const amount = Number(askNaira.replace(/,/g, '')) || 0
  const usdc = street ? Math.ceil((amount / street) * 100) / 100 : 0
  const valid = isAddress(payTo)

  const make = useCallback(async () => {
    if (!street || amount <= 0 || !valid) return
    const reference = bs58.encode(crypto.getRandomValues(new Uint8Array(32)))
    const url =
      `solana:${payTo.trim()}?amount=${usdc}&spl-token=${USDC_MINT}&reference=${reference}` +
      `&label=${encodeURIComponent('Street Rate')}&message=${encodeURIComponent(`${naira(amount)} at ${num(street)} per dollar`)}`
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: '#050817', light: '#eef2ff' } })
    setPaid(null)
    setRequest({ url, qr, reference, usdc, recipient: payTo.trim(), naira: amount })
  }, [amount, payTo, street, usdc, valid])

  useEffect(() => {
    if (poll.current) clearInterval(poll.current)
    if (!request || paid?.enough) return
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

  const status = !request ? null : paid?.enough ? 'paid' : paid?.failed ? 'failed' : paid ? 'short' : 'waiting'

  return (
    <div id="request" className="card brackets flex h-full flex-col gap-[26px] p-[26px]">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <CardTag letter="A">Request</CardTag>
        </div>
        <Corner href="#request" />
      </div>
      <div>
        <h3 className="subtitle text-[28px]">Ask for naira, get paid in USDC.</h3>
        <p className="mt-3 max-w-[470px] text-[16px] leading-[1.55] text-muted">Type what you want in naira. The request asks for the USDC that really comes to that much.</p>
      </div>
      <div className="dots flex flex-1 items-center justify-center rounded-[2px] border border-line bg-[rgba(5,8,23,0.55)] p-5 md:p-8">
        <div className="w-full max-w-[420px] rounded-[3px] border border-line bg-panel p-5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11.5px] text-muted">USDC · Solana Pay</span>
            {status === 'paid' ? <StatusTag tone="green">Paid</StatusTag> : status ? <StatusTag tone="amber">{status === 'waiting' ? 'Awaiting payment' : status === 'short' ? 'Short' : 'Failed'}</StatusTag> : <StatusTag tone="muted">Draft</StatusTag>}
          </div>
          {!request ? (
            <>
              <label className="mt-4 block text-[13px] text-muted" htmlFor="ask">
                Amount in naira
              </label>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[30px] font-semibold text-ink">₦</span>
                <input id="ask" inputMode="numeric" value={askNaira} onChange={(e) => setAskNaira(e.target.value)} className="num w-full bg-transparent text-[34px] font-semibold tracking-[-0.02em] text-ink outline-none" />
              </div>
              <p className="num text-[13px] text-muted">
                {street ? (
                  <>
                    = <span className="text-ink">{num(usdc)} USDC</span> at the exchange rate. The listed price would say {headline ? num(amount / headline) : '…'}.
                  </>
                ) : (
                  'Reading the rate…'
                )}
              </p>
              <input aria-label="Your Solana address" placeholder="Your Solana address" value={payTo} onChange={(e) => setPayTo(e.target.value)} className="field mt-4 font-mono !text-[13px]" />
              {payTo.trim() && !valid && <p className="mt-2 text-[13px] text-amber">That is not a Solana address.</p>}
              <button onClick={make} disabled={!valid || !street || amount <= 0} className="btn-primary mt-4 h-[46px] w-full text-[15px] text-white disabled:cursor-not-allowed disabled:opacity-40">
                Make request
              </button>
            </>
          ) : (
            <div className="mt-4">
              <div className="flex gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={request.qr} alt="Solana Pay request QR code" width={132} height={132} className="h-[132px] w-[132px] rounded-[3px]" />
                <div className="min-w-0">
                  <p className="num text-[30px] font-semibold leading-none tracking-[-0.02em]">{num(request.usdc)}</p>
                  <p className="mt-1 text-[13px] text-muted">USDC for {naira(request.naira)}</p>
                  <p className="mt-3 text-[13px] leading-[1.5] text-muted">
                    {status === 'paid' && paid ? (
                      <a className="text-green underline underline-offset-2" href={`https://solscan.io/tx/${paid.signature}`} target="_blank" rel="noreferrer">
                        {num(paid.receivedUsdc)} USDC received. See it on Solana
                      </a>
                    ) : status === 'short' && paid ? (
                      <a className="text-amber underline underline-offset-2" href={`https://solscan.io/tx/${paid.signature}`} target="_blank" rel="noreferrer">
                        Only {num(paid.receivedUsdc)} USDC arrived
                      </a>
                    ) : status === 'failed' ? (
                      <span className="text-amber">A payment was sent but failed on chain.</span>
                    ) : (
                      'Scan with a Solana wallet. This page checks the chain every 5 seconds.'
                    )}
                  </p>
                </div>
              </div>
              <p className="mt-4 max-h-[58px] overflow-hidden break-all rounded-[2px] bg-canvas p-3 font-mono text-[10.5px] leading-[1.45] text-dim">{request.url}</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => navigator.clipboard?.writeText(request.url)} className="btn-secondary h-[40px] flex-1 text-[14px] text-ink">
                  Copy link
                </button>
                <button onClick={() => { setRequest(null); setPaid(null) }} className="btn-secondary h-[40px] flex-1 text-[14px] text-ink">
                  New request
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <Attribution extra="Exchange rate: exchange tickers. Payments are read from Solana mainnet." />
    </div>
  )
}

/* B. Wallet: every token in a Solana wallet, in naira at both rates. */
function WalletCard() {
  const { rate } = useData()
  const street = rate?.street ?? null
  const headline = rate?.headline ?? null
  const [address, setAddress] = useState('')
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [busy, setBusy] = useState(false)

  const check = useCallback(async (addr: string) => {
    setBusy(true)
    setWallet(null)
    try {
      setWallet(await fetch(`/api/wallet?address=${encodeURIComponent(addr.trim())}&currency=NGN`).then((x) => x.json()))
    } catch (e) {
      setWallet({ error: (e as Error).message } as Wallet)
    } finally {
      setBusy(false)
    }
  }, [])

  const ok = wallet && !wallet.error && street && headline
  return (
    <div id="wallet" className="card brackets flex h-full flex-col gap-[26px] p-[26px]">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <CardTag letter="B" tone="green">Wallet</CardTag>
        </div>
        <Corner href="#wallet" />
      </div>
      <div>
        <h3 className="subtitle text-[28px]">See a wallet in naira.</h3>
        <p className="mt-3 text-[16px] leading-[1.55] text-muted">Paste any Solana address. Nothing to connect and nothing to sign.</p>
      </div>
      <div className="flex flex-1 flex-col rounded-[2px] border border-line bg-[rgba(5,8,23,0.55)] p-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (address.trim()) check(address)
          }}
        >
          <input aria-label="Solana wallet address" placeholder="Solana wallet address" value={address} onChange={(e) => setAddress(e.target.value)} className="field font-mono !py-[10px] !text-[13px]" />
          <button disabled={busy || !address.trim()} className="btn-primary h-[44px] shrink-0 px-4 text-[14px] text-white disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? 'Reading' : 'Check'}
          </button>
        </form>
        {!wallet && !busy && (
          <div className="flex flex-1 flex-col items-start justify-center px-1 py-6">
            <p className="text-[14px] leading-[1.55] text-muted">You will see each token, what wallet apps would show in naira, and what it sells for.</p>
            <button
              onClick={() => {
                setAddress(EXAMPLE_WALLET)
                check(EXAMPLE_WALLET)
              }}
              className="group mt-3 inline-flex items-center gap-2 text-[14px] text-link"
            >
              Try an example wallet <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        )}
        {busy && <p className="px-1 py-6 text-[14px] text-muted">Reading balances on Solana mainnet…</p>}
        {wallet?.error && <p className="px-1 py-6 text-[14px] text-amber">{wallet.error}</p>}
        {ok && (
          <>
            <ul className="mt-3 flex-1">
              {wallet.holdings.slice(0, 5).map((h, i) => (
                <motion.li key={h.mint} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.4 }} className="flex items-center gap-3 border-b border-green/30 py-[10px]">
                  <span className="label flex h-7 w-9 shrink-0 items-center justify-center rounded-[2px] bg-[rgba(138,169,255,0.12)] !text-[10px] text-muted">{h.symbol.slice(0, 4)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] text-ink">{h.name}</span>
                    <span className="num block text-[12px] text-dim">
                      {num(h.amount, h.amount < 1 ? 4 : 2)} {h.symbol}
                      {!h.isDollarCoin && h.shareOfLiquidityPct !== null && h.shareOfLiquidityPct > 1 ? ` · ${num(h.shareOfLiquidityPct, 1)}% of its liquidity, expect less` : ''}
                    </span>
                  </span>
                  <span className="num text-[15px] text-ink">{naira((h.valueUsd ?? 0) * street)}</span>
                </motion.li>
              ))}
              {wallet.holdings.length === 0 && <li className="py-4 text-[14px] text-muted">No priced tokens in this wallet.</li>}
            </ul>
            <div className="num mt-3 flex items-end justify-between gap-3 text-[12.5px] text-dim">
              <span>
                Wallet apps show {naira(wallet.totalUsd * headline)}
                {wallet.holdings.length > 5 ? ` · ${wallet.holdings.length - 5} more tokens` : ''}
                {wallet.unpriced > 0 ? ` · ${wallet.unpriced} not priced` : ''}
              </span>
              <span className="text-right">
                Sells for <span className="text-[17px] font-semibold text-green">{naira(wallet.totalUsd * street)}</span>
              </span>
            </div>
          </>
        )}
      </div>
      <Attribution extra="Token prices and liquidity: onchain tokens endpoint. Balances: Solana mainnet." />
    </div>
  )
}

/* C. History: the listed price against the exchange rate over 90 days. */
function Chart({ points }: { points: Point[] }) {
  const reduce = useReducedMotion()
  const W = 720
  const H = 300
  const padL = 46
  const padR = 64
  const padY = 22
  if (points.length < 2) return <div className="h-[300px]" />
  const values = points.flatMap((p) => (p.street ? [p.headline, p.street] : [p.headline]))
  const lo = Math.floor(Math.min(...values) / 50) * 50
  const hi = Math.ceil(Math.max(...values) / 50) * 50
  const x = (i: number) => padL + (i / (points.length - 1)) * (W - padL - padR)
  const y = (v: number) => H - padY - ((v - lo) / (hi - lo || 1)) * (H - padY * 2)
  const path = (pick: (p: Point) => number | null) =>
    points
      .map((p, i) => [i, pick(p)] as const)
      .filter(([, v]) => v !== null)
      .map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(v as number).toFixed(1)}`)
      .join(' ')
  const streetPath = path((p) => p.street)
  const headPath = path((p) => p.headline)
  const last = points[points.length - 1]
  const lastStreet = [...points].reverse().find((p) => p.street)?.street ?? null
  const ticks = [lo, lo + (hi - lo) / 2, hi]
  const draw = { initial: { pathLength: reduce ? 1 : 0 }, whileInView: { pathLength: 1 }, viewport: { once: true }, transition: { duration: 1.6, ease: [0.7, 0, 0.2, 1] as const } }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Naira per dollar over 90 days: the exchange rate against the listed price">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="rgba(132,160,255,0.12)" />
          <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#7886af">
            {num(t, 0)}
          </text>
        </g>
      ))}
      <path d={`${streetPath} L${x(points.length - 1)},${y(lo)} L${x(0)},${y(lo)} Z`} fill="url(#fillStreet)" opacity="0.5" />
      <defs>
        <linearGradient id="fillStreet" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3fe0b5" stopOpacity="0.28" />
          <stop offset="1" stopColor="#3fe0b5" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path d={headPath} fill="none" stroke="#8aa9ff" strokeWidth="2" {...draw} />
      <motion.path d={streetPath} fill="none" stroke="#3fe0b5" strokeWidth="2" {...draw} />
      <circle cx={x(points.length - 1)} cy={y(last.headline)} r="3.5" fill="#8aa9ff" />
      <text x={x(points.length - 1) + 8} y={y(last.headline) + 4} fontSize="12" fill="#eef2ff">
        {num(last.headline, 0)}
      </text>
      {lastStreet && (
        <>
          <circle cx={x(points.length - 1)} cy={y(lastStreet)} r="3.5" fill="#3fe0b5" />
          <text x={x(points.length - 1) + 8} y={y(lastStreet) + 4} fontSize="12" fill="#eef2ff">
            {num(lastStreet, 0)}
          </text>
        </>
      )}
      <text x={padL} y={H - 4} fontSize="11" fill="#7886af">
        {new Date(points[0].date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
      </text>
      <text x={W - padR} y={H - 4} textAnchor="end" fontSize="11" fill="#7886af">
        {new Date(last.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
      </text>
    </svg>
  )
}

function HistoryCard() {
  const { rate, points, gapStats, streetSource } = useData()
  const luno = rate?.quotes.find((q) => q.source === 'coingecko')
  const widest = useMemo(() => {
    let best: { date: string; gap: number } | null = null
    for (const p of points) {
      if (!p.street) continue
      const gap = (p.street / p.headline - 1) * 100
      if (!best || gap > best.gap) best = { date: p.date, gap }
    }
    return best
  }, [points])
  return (
    <div id="history" className="card brackets grid gap-8 p-[26px] lg:grid-cols-[480px_1fr] lg:gap-10">
      <div className="flex flex-col gap-[26px]">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <CardTag letter="C" tone="amber">History</CardTag>
          </div>
          <Corner href="#history" />
        </div>
        <div>
          <h3 className="subtitle text-[28px]">The gap, over 90 days.</h3>
          <p className="mt-3 text-[16px] leading-[1.55] text-muted">
            {gapStats ? `It ran from ${num(gapStats.min, 1)}% to ${num(gapStats.max, 1)}%, and was ${num(gapStats.median, 1)}% on a typical day.` : 'Loading the last 90 days.'}
          </p>
        </div>
        <ul>
          <li className="flex items-center gap-3 border-b border-line py-3">
            <span className="label rounded-[2px] bg-[#8aa9ff] px-2 py-1 !text-[11px] text-[#07102e]">Listed</span>
            <span className="flex-1 text-[14px] text-muted">Coingecko price</span>
            <span className="num text-[19px] font-semibold">{rate?.headline ? naira(rate.headline) : '…'}</span>
          </li>
          <li className="flex items-center gap-3 border-b border-line py-3">
            <span className="label rounded-[2px] bg-green px-2 py-1 !text-[11px] text-[#04231b]">Street</span>
            <span className="flex-1 text-[14px] text-muted">{luno ? `${luno.exchange} ${luno.pair}` : 'Nigerian exchange'}</span>
            <span className="num text-[19px] font-semibold">{rate?.street ? naira(rate.street) : '…'}</span>
          </li>
        </ul>
        <div className="flex items-center gap-3 rounded-[2px] border border-line bg-[rgba(5,8,23,0.55)] px-4 py-3 text-[14px]">
          <span className="text-ink">Listed</span>
          <span className="h-px flex-1 border-t border-dashed border-line" />
          <ArrowRight size={14} className="text-amber" />
          <span className="text-ink">Street</span>
          <span className="num text-amber">{rate?.gapPct != null ? pct(rate.gapPct) : ''}</span>
        </div>
        {widest && (
          <p className="num text-[13px] text-dim">
            Widest: {pct(widest.gap)} on {new Date(widest.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.
          </p>
        )}
      </div>
      <div className="rounded-[2px] border border-line bg-[rgba(5,8,23,0.55)] p-5">
        <div className="flex items-center justify-between">
          <span className="label !text-[11.5px] text-dim">Naira per dollar · last 90 days</span>
          <span className="flex items-center gap-4 text-[12.5px] text-muted">
            <span className="flex items-center gap-2">
              <span className="h-[2px] w-4 bg-green" /> Street
            </span>
            <span className="flex items-center gap-2">
              <span className="h-[2px] w-4 bg-[#8aa9ff]" /> Listed
            </span>
          </span>
        </div>
        <div className="mt-4">
          <Chart points={points} />
        </div>
        <Attribution className="mt-2" extra={`Listed line: tether market chart in NGN.${streetSource ? ` Street line: ${streetSource}.` : ''}`} />
      </div>
    </div>
  )
}

export default function Tools() {
  return (
    <Section id="tools">
      <div className="dots pointer-events-none absolute inset-0 opacity-40" style={{ maskImage: 'linear-gradient(black, transparent 60%)' }} />
      <Container className="relative">
        <SectionHead
          eyebrow="What it does"
          icon={<LayoutGrid size={12} />}
          title={
            <>
              One rate you can
              <br />
              actually sell at.
            </>
          }
          lead="Price a request, check a wallet or look back 90 days. All three use the same two numbers."
          link={{ href: '#calculator', label: 'Try an amount' }}
        />
        <div className="mt-14 grid gap-[26px] lg:grid-cols-[717fr_497fr]">
          <Reveal>
            <RequestCard />
          </Reveal>
          <Reveal delay={0.1}>
            <WalletCard />
          </Reveal>
        </div>
        <Reveal className="mt-[26px]">
          <HistoryCard />
        </Reveal>
      </Container>
    </Section>
  )
}
