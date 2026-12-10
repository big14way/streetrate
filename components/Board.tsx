'use client'

import { useEffect, useMemo, useState } from 'react'
import { Globe2, Pause, Play, PlaneTakeoff } from 'lucide-react'
import { useData } from './data'
import Flap from './Flap'
import { Attribution, Container, Eyebrow, Reveal, Section, TextLink } from './ui'
import { num, pct, rate as fmtRate } from '@/lib/format'

const PAGE = 6

// The departures board: every currency where Coingecko lists a USDT pair on a local exchange.
export default function Board() {
  const { rows } = useData()
  const [page, setPage] = useState(0)
  const [running, setRunning] = useState(true)
  const [clock, setClock] = useState('')

  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  useEffect(() => {
    if (!running || pages < 2) return
    const t = setInterval(() => setPage((p) => (p + 1) % pages), 6000)
    return () => clearInterval(t)
  }, [running, pages])
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))
    tick()
    const t = setInterval(tick, 15000)
    return () => clearInterval(t)
  }, [])

  const shown = rows.slice(page * PAGE, page * PAGE + PAGE)
  const stats = useMemo(() => {
    if (!rows.length) return null
    const wide = rows.filter((r) => Math.abs(r.gapPct) >= 2).length
    const top = rows[0]
    return { count: rows.length, wide, top }
  }, [rows])

  return (
    <Section id="currencies">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px]" style={{ background: 'radial-gradient(60% 100% at 50% 0%, rgba(76,125,255,0.10), transparent)' }} />
      <Container className="relative">
        <Reveal>
          <Eyebrow icon={<Globe2 size={12} />}>Currencies</Eyebrow>
          <div className="mt-8 grid items-end gap-8 lg:grid-cols-[655px_1fr]">
            <h2 className="title text-[40px] md:text-[64px]">
              It is not only
              <br />
              the naira.
            </h2>
            <div className="lg:justify-self-end">
              <dl className="grid grid-cols-3">
                {[
                  ['Currencies', stats ? String(stats.count) : '…'],
                  ['Off by 2% or more', stats ? String(stats.wide) : '…'],
                  ['Widest today', stats ? `${stats.top.currency} ${pct(stats.top.gapPct)}` : '…'],
                ].map(([k, v], i) => (
                  <div key={k} className={`pr-3 md:pr-6 ${i ? 'border-l border-line pl-3 md:pl-6' : ''}`}>
                    <dt className="label text-dim">{k}</dt>
                    <dd className="num mt-1 text-[19px] tracking-[-0.02em] sm:whitespace-nowrap md:text-[30px]">{v}</dd>
                  </div>
                ))}
              </dl>
              <TextLink href="#sources">Where the numbers come from</TextLink>
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-14">
          <div
            className="rounded-[6px] px-4 pb-[18px] pt-[22px] md:px-6"
            style={{
              background: 'linear-gradient(#080b17, #05070d)',
              boxShadow: 'inset 0 0 0 1px rgba(138,169,255,0.12), inset 0 1px 0 rgba(255,255,255,0.06), 0 50px 90px -40px rgba(0,0,0,0.9), 0 0 0 6px #04060c, 0 0 0 7px rgba(138,169,255,0.10)',
            }}
          >
            <div className="flex flex-wrap items-center gap-4">
              <PlaneTakeoff size={17} className="text-amber" />
              <span className="text-[15px] font-bold uppercase tracking-[0.28em]" style={{ fontVariationSettings: '"wdth" 75, "wght" 700' }}>
                Listed vs street
              </span>
              <span className="text-[13px] text-dim">Live quotes for one dollar of USDT</span>
              <span className="ml-auto flex items-center gap-3">
                <Flap text={clock || '--:--'} small tone="amber" stagger={0} />
                <button onClick={() => setRunning((v) => !v)} className="btn-secondary label flex h-[34px] items-center gap-2 px-3 !text-[11px] text-muted">
                  {running ? <Pause size={11} /> : <Play size={11} />}
                  {running ? 'Pause' : 'Play'}
                </button>
              </span>
            </div>

            <div className="mt-6 overflow-x-auto">
              <div className="min-w-[1150px]">
                <div className="label grid grid-cols-[215px_240px_240px_160px_60px_1fr] gap-x-5 border-b border-line pb-3 !text-[11.5px] text-dim">
                  <span>Pair</span>
                  <span>Listed price</span>
                  <span>Exchange rate</span>
                  <span>Gap</span>
                  <span>Exch.</span>
                  <span>Status</span>
                </div>
                {Array.from({ length: PAGE }).map((_, i) => {
                  const r = shown[i]
                  const wide = r ? Math.abs(r.gapPct) >= 2 : false
                  return (
                    <div key={i} className="grid grid-cols-[215px_240px_240px_160px_60px_1fr] items-center gap-x-5 border-b border-[rgba(132,160,255,0.07)] py-[10px]">
                      <Flap text={r ? `USDT→${r.currency}` : ''} width={8} />
                      <Flap text={r ? fmtRate(r.headline) : ''} width={9} align="right" tone="ink" />
                      <Flap text={r ? fmtRate(r.street) : ''} width={9} align="right" />
                      <Flap text={r ? pct(r.gapPct) : ''} width={6} align="right" tone={wide ? 'amber' : 'green'} />
                      <Flap text={r ? String(r.exchanges) : ''} width={2} align="right" tone="ink" />
                      <Flap text={r ? (wide ? 'WIDE' : 'CLOSE') : ''} width={5} tone={wide ? 'amber' : 'green'} />
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <Attribution extra="Listed: simple price. Exchange rate: volume-weighted USDT quotes on exchanges that trade that currency." />
              <div className="flex items-center gap-2">
                {Array.from({ length: pages }).map((_, i) => (
                  <button
                    key={i}
                    aria-label={`Page ${i + 1} of ${pages}`}
                    onClick={() => {
                      setPage(i)
                      setRunning(false)
                    }}
                    className={`h-[6px] w-6 rounded-[1px] transition-colors ${i === page ? 'bg-amber' : 'bg-line hover:bg-[rgba(138,169,255,0.4)]'}`}
                  />
                ))}
                <span className="num ml-2 text-[12.5px] text-dim">
                  {rows.length ? `${page * PAGE + 1} to ${Math.min(rows.length, page * PAGE + PAGE)} of ${rows.length}` : ''}
                </span>
              </div>
            </div>
          </div>
        </Reveal>
        <p className="num mt-8 text-[14px] text-dim">Widest gaps first. A gap of 2% or more is marked wide. {stats ? `Volume-weighted across ${num(rows.reduce((s, r) => s + r.exchanges, 0), 0)} exchange listings.` : ''}</p>
      </Container>
    </Section>
  )
}
