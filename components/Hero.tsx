'use client'

import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useMemo } from 'react'
import { useData } from './data'
import Globe, { type Pin } from './Globe'
import { Attribution, PrimaryLink, SecondaryLink, StatusTag } from './ui'
import { naira, num, pct } from '@/lib/format'

const EASE = [0.22, 1, 0.36, 1] as const
const SAMPLE_USD = 500

// Where each currency's pin sits on the globe (the country's main city).
const PLACE: Record<string, { lon: number; lat: number }> = {
  NGN: { lon: 3.4, lat: 6.5 },
  INR: { lon: 72.9, lat: 19.1 },
  UAH: { lon: 30.5, lat: 50.4 },
  ARS: { lon: -58.4, lat: -34.6 },
  ZAR: { lon: 28.0, lat: -26.2 },
  KRW: { lon: 127.0, lat: 37.6 },
}

// Bar widths for the ticket's barcode strip; decoration only.
const BARS = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 1, 2, 3, 1, 1, 2]

function Ticket() {
  const { rate } = useData()
  const street = rate?.street ?? null
  const headline = rate?.headline ?? null
  const luno = rate?.quotes.find((q) => q.source === 'coingecko')
  return (
    <div
      className="relative w-[363px] rounded-[14px] text-ink"
      style={{
        background: 'linear-gradient(158deg, #24398f 0%, #15235e 42%, #0c1440 100%)',
        boxShadow: '0 40px 80px -30px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(170,195,255,0.22), inset 0 1px 0 rgba(255,255,255,0.18)',
      }}
    >
      <div className="px-6 pb-5 pt-5">
        <div className="flex items-center justify-between text-[rgba(214,224,255,0.72)]">
          <span className="label !text-[11px]">Street Rate · sale</span>
          <span className="font-mono text-[11px]">USDT/NGN</span>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span className="text-[38px] font-semibold leading-none tracking-[-0.03em]">USDC</span>
          <span className="h-px flex-1 border-t border-dashed border-[rgba(214,224,255,0.4)]" />
          <span className="text-[38px] font-semibold leading-none tracking-[-0.03em]">NGN</span>
        </div>
        <div className="mt-2 flex justify-between text-[12.5px] text-[rgba(214,224,255,0.72)]">
          <span>On Solana</span>
          <span>Naira</span>
        </div>
      </div>
      {/* Perforation with a notch on each side. */}
      <div className="relative h-0 border-t border-dashed border-[rgba(214,224,255,0.3)]">
        <span className="absolute -left-[9px] -top-[9px] h-[18px] w-[18px] rounded-full bg-canvas" />
        <span className="absolute -right-[9px] -top-[9px] h-[18px] w-[18px] rounded-full bg-canvas" />
      </div>
      <div className="px-6 pb-6 pt-5">
        <span className="label !text-[11px] text-[rgba(214,224,255,0.72)]">You get</span>
        <p className="num mt-1 text-[32px] font-semibold leading-tight tracking-[-0.02em]">{street ? naira(SAMPLE_USD * street) : '₦ …'}</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            ['Sold', `${SAMPLE_USD} USDC`],
            ['Quoted on', luno?.exchange ?? '…'],
            ['Listed says', headline ? naira(SAMPLE_USD * headline) : '…'],
          ].map(([k, v]) => (
            <div key={k}>
              <span className="label !text-[10px] text-[rgba(214,224,255,0.6)]">{k}</span>
              <p className="num mt-1 text-[13.5px] font-semibold">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-end justify-between">
          <div className="flex h-[30px] items-stretch gap-[2px] opacity-80" aria-hidden="true">
            {BARS.map((w, i) => (
              <span key={i} className="bg-[rgba(214,224,255,0.85)]" style={{ width: w }} />
            ))}
          </div>
          <StatusTag tone="green">Live</StatusTag>
        </div>
      </div>
    </div>
  )
}

export default function Hero() {
  const { rate, rows, gapStats } = useData()
  const reduce = useReducedMotion()
  const street = rate?.street ?? null
  const headline = rate?.headline ?? null
  const gap = rate?.gapPct ?? null
  const luno = rate?.quotes.find((q) => q.source === 'coingecko')

  const pins = useMemo<Pin[]>(() => {
    const out: Pin[] = []
    for (const r of rows) {
      const place = PLACE[r.currency]
      if (!place || Math.abs(r.gapPct) < 1) continue
      out.push({ ...place, label: `${r.currency} ${pct(r.gapPct)}`, strong: r.currency === 'NGN' })
    }
    return out
  }, [rows])

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease: EASE },
  })

  return (
    <section className="relative overflow-hidden px-5 md:px-10">
      {/* Backdrop: dot grid and two soft glows. */}
      <div className="dots pointer-events-none absolute inset-0 opacity-70" style={{ maskImage: 'radial-gradient(70% 70% at 70% 45%, black, transparent)' }} />
      <div className="pointer-events-none absolute -left-40 top-10 h-[520px] w-[520px] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(76,125,255,0.18), transparent)' }} />
      <div className="pointer-events-none absolute right-[-10%] top-[-20%] h-[760px] w-[760px] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(124,92,255,0.16), transparent)' }} />

      <div className="relative mx-auto min-h-[calc(100svh-72px)] w-full max-w-[1240px] pb-16 pt-[72px] lg:min-h-[846px]">
        {/* Globe, ticket and floating quote sit behind the headline on the right. */}
        <div className="pointer-events-none absolute right-[-150px] top-[70px] hidden w-[640px] lg:block xl:right-[-110px]">
          <motion.div initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, ease: EASE }}>
            <Globe pins={pins} lon0={40} lat0={-10} />
          </motion.div>
        </div>
        <motion.div className="absolute right-[-40px] top-[452px] hidden xl:block" {...rise(0.55)}>
          <div className="w-[226px] rounded-[3px] border border-line bg-[rgba(8,14,40,0.86)] p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold">USDT → NGN</span>
              <StatusTag tone="green">{luno?.exchange ?? 'Live'}</StatusTag>
            </div>
            <div className="mt-3 h-[2px] w-full overflow-hidden bg-line">
              <div className="h-full w-full origin-left bg-amber" style={{ animation: 'draw-x 5.4s linear infinite' }} />
            </div>
            <div className="num mt-3 flex items-center justify-between text-[12.5px] text-muted">
              <span>{street ? `₦${num(street)} per dollar` : 'loading'}</span>
              <span>{gap !== null ? pct(gap) : ''}</span>
            </div>
          </div>
        </motion.div>
        <motion.div
          className="absolute right-[190px] top-[414px] hidden lg:block"
          initial={{ opacity: 0, y: reduce ? 0 : 24, rotate: -3 }}
          animate={{ opacity: 1, y: 0, rotate: -3 }}
          transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
        >
          <Ticket />
        </motion.div>

        <div className="relative">
          <motion.a href="#history" className="inline-flex h-[34px] items-center overflow-hidden rounded-[2px] bg-[rgba(8,14,40,0.6)] shadow-[inset_0_0_0_1px_var(--line)]" {...rise(0)}>
            <span className="label flex h-full items-center bg-amber px-3 !text-[11px] text-[#2b1a00]">Live</span>
            <span className="num px-3 text-[14px] text-muted">
              {gap !== null ? `Today the two rates are ${num(Math.abs(gap), 1)}% apart` : 'Reading today’s rates'}
            </span>
            <ArrowRight size={13} className="mr-3 text-amber" />
          </motion.a>

          <motion.h1 className="display num mt-8 text-[46px] text-ink sm:text-[72px] lg:text-[108px]" {...rise(0.08)}>
            Listed at {headline ? naira(headline) : '₦ …'}.
            <br />
            Sells for {street ? naira(street) : '₦ …'}.
          </motion.h1>

          <motion.p className="mt-8 max-w-[470px] text-[18px] leading-[1.6] text-muted" {...rise(0.16)}>
            The naira price shown for USDC is not the price Nigerian exchanges pay for it. Street Rate shows both, for any amount or any Solana wallet.
          </motion.p>

          <motion.div className="mt-8 flex flex-wrap items-center gap-3" {...rise(0.24)}>
            <PrimaryLink href="#wallet">Check a wallet</PrimaryLink>
            <SecondaryLink href="#calculator">Try an amount</SecondaryLink>
          </motion.div>

          <motion.dl className="mt-12 grid max-w-[520px] grid-cols-3 border-t border-line" {...rise(0.32)}>
            {[
              ['Gap today', gap !== null ? pct(gap) : '…'],
              [`On $${SAMPLE_USD}`, street && headline ? naira(SAMPLE_USD * (street - headline)) : '…'],
              ['Last 90 days', gapStats ? `${num(gapStats.min, 1)} to ${num(gapStats.max, 1)}%` : '…'],
            ].map(([k, v], i) => (
              <div key={k} className={`pt-4 ${i ? 'border-l border-line pl-3 sm:pl-5' : ''}`}>
                <dt className="label text-dim">{k}</dt>
                <dd className="num mt-1 text-[17px] tracking-[-0.02em] text-ink sm:text-[24px]">{v}</dd>
              </div>
            ))}
          </motion.dl>
          <Attribution className="mt-5" extra="Listed price: simple price. Exchange rate: exchange tickers." />
        </div>
      </div>
    </section>
  )
}
