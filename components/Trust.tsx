'use client'

import { ArrowRight, Eye, KeyRound, Quote, ScanLine, ShieldCheck, Tags } from 'lucide-react'
import { useData } from './data'
import { Attribution, Container, Reveal, Section, SectionHead } from './ui'
import { naira, num } from '@/lib/format'

const REPO = 'https://github.com/big14way/streetrate'
const CELLS = [
  { icon: Eye, title: 'Nothing to connect', text: 'You paste a public address. No wallet connection, no signature and no account.', tag: 'Read only' },
  { icon: ScanLine, title: 'Paid means paid', text: 'A request shows Paid only after the transaction is read and the USDC amount matches.', tag: 'Checked on Solana' },
  { icon: Tags, title: 'A source on every number', text: 'Each figure names where it came from. Anything not from Coingecko says so.', tag: 'Labelled' },
  { icon: KeyRound, title: 'The key stays on the server', text: 'The Coingecko key never reaches your browser. The page calls its own API.', tag: 'Server side' },
]

// The builder's own sale. The listed range for that week is read from the 90-day history;
// the recorded figures are used once those days fall out of the window.
const SALE = { price: 1421, said: '10 December 2026', from: '2026-11-30', to: '2026-12-09', recorded: { lo: 1354.5, hi: 1363.15 } }

export default function Trust() {
  const { rate, points } = useData()
  const days = points.filter((p) => p.date >= SALE.from && p.date <= SALE.to).map((p) => p.headline)
  const week = days.length >= 8 ? { lo: Math.min(...days), hi: Math.max(...days) } : SALE.recorded
  return (
    <>
      <Section id="trust">
        <Container>
          <SectionHead
            eyebrow="How it is built"
            icon={<ShieldCheck size={12} />}
            title={
              <>
                Reads public data.
                <br />
                Holds nothing.
              </>
            }
            lead="Street Rate never asks for a wallet connection, and no money passes through it."
            link={{ href: REPO, label: 'Read the code' }}
          />
          <Reveal className="mt-14">
            <div className="card brackets">
              <div className="flex items-center justify-between border-b border-line px-5 py-3" style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(138,169,255,0.05) 0 6px, transparent 6px 12px)' }}>
                <span className="flex items-center gap-3">
                  <ShieldCheck size={14} className="text-amber" />
                  <span className="label !text-[11.5px] text-ink">What it can and cannot do</span>
                </span>
                <span className="label !text-[11px] text-dim">Open source</span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4">
                {CELLS.map((c, i) => (
                  <div key={c.title} className={`p-7 ${i ? 'border-t border-line sm:border-l lg:border-t-0' : ''} ${i === 2 ? 'sm:border-l-0 lg:border-l' : ''}`}>
                    <c.icon size={24} className="text-link" strokeWidth={1.5} />
                    <h3 className="mt-5 text-[20px] leading-[1.3] tracking-[-0.015em]">{c.title}</h3>
                    <p className="mt-2 text-[14.5px] leading-[1.55] text-muted">{c.text}</p>
                    <p className="label mt-4 !text-[11px] text-amber">{c.tag}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </Container>
      </Section>

      {/* The builder's own sale, in the wide statement card, with today's quotes under it. */}
      <section className="relative px-5 pb-[110px] pt-10 md:px-10">
        <Container>
          <Reveal>
            <div className="grid overflow-hidden rounded-[14px] lg:grid-cols-[1fr_364px]" style={{ background: 'linear-gradient(158deg, #1e3078 0%, #121e52 46%, #0a1236 100%)', boxShadow: '0 40px 80px -40px rgba(0,0,0,0.8)' }}>
              <div className="p-8 md:p-12">
                <span className="flex items-center gap-3">
                  <Quote size={14} className="text-amber" />
                  <span className="label !text-[11.5px] text-[rgba(214,224,255,0.72)]">From the builder</span>
                </span>
                <p className="num mt-7 max-w-[760px] text-[26px] leading-[1.2] tracking-[-0.025em] md:text-[34px]">“I sold last week on Bybit P2P for {naira(SALE.price)}.”</p>
                <div className="mt-8 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue text-[13px] font-semibold">GI</span>
                  <span>
                    <span className="block text-[15px] font-semibold">Godswill Idolor</span>
                    <span className="block text-[13px] text-[rgba(214,224,255,0.72)]">Built Street Rate. Said on {SALE.said}.</span>
                  </span>
                </div>
                <div className="mt-8 border-t border-[rgba(214,224,255,0.18)] pt-5">
                  <span className="label !text-[11px] text-[rgba(214,224,255,0.6)]">Today, one dollar of USDT</span>
                  <ul className="num mt-3 flex flex-wrap gap-x-8 gap-y-2 text-[14.5px]">
                    {(rate?.quotes ?? []).map((q) => (
                      <li key={q.exchangeId}>
                        <span className="font-semibold">{q.exchange}</span> ₦{num(q.price)}{' '}
                        <span className="text-[12.5px] text-[rgba(214,224,255,0.6)]">{q.source === 'coingecko' ? 'Coingecko, used for the rate' : 'its own listings, not Coingecko'}</span>
                      </li>
                    ))}
                    {!rate && <li className="text-[rgba(214,224,255,0.6)]">Reading today’s quotes.</li>}
                  </ul>
                </div>
                <Attribution className="mt-6" extra="Listed price for that week: tether market chart in NGN." />
              </div>
              <div className="border-t border-dashed border-[rgba(214,224,255,0.25)] p-8 lg:border-l lg:border-t-0">
                <span className="label !text-[11px] text-[rgba(214,224,255,0.72)]">His sale</span>
                <p className="mt-3 flex items-center gap-2 text-[28px] font-semibold tracking-[-0.03em]">
                  USDT <ArrowRight size={18} className="text-amber" /> NGN
                </p>
                <div className="mt-5 border-t border-[rgba(214,224,255,0.18)] pt-5">
                  <span className="label !text-[11px] text-[rgba(214,224,255,0.6)]">Listed that week</span>
                  <p className="num mt-1 text-[22px] text-[rgba(214,224,255,0.6)] line-through">
                    {naira(week.lo)} to {naira(week.hi)}
                  </p>
                </div>
                <div className="mt-5">
                  <span className="label !text-[11px] text-[rgba(214,224,255,0.6)]">He was paid</span>
                  <p className="num mt-1 text-[40px] font-semibold leading-none tracking-[-0.02em] text-green">{naira(SALE.price)}</p>
                  <p className="num mt-3 text-[13px] text-[rgba(214,224,255,0.72)]">
                    {num((SALE.price / week.hi - 1) * 100, 1)}% to {num((SALE.price / week.lo - 1) * 100, 1)}% above the listed price.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  )
}
