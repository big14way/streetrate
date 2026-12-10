'use client'

import { useEffect, useState } from 'react'
import { Calculator as CalcIcon, ChevronDown } from 'lucide-react'
import { useData, type Rate } from './data'
import Flap from './Flap'
import { Attribution, Container, Eyebrow, Reveal, Section } from './ui'
import { money, num, pct, rate as fmtRate, SYMBOL } from '@/lib/format'

export default function Calculator() {
  const { rate: ngn, rows, gapStats } = useData()
  const [currency, setCurrency] = useState('NGN')
  const [other, setOther] = useState<Rate | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [dollars, setDollars] = useState('500')

  useEffect(() => {
    if (currency === 'NGN') return
    let live = true
    fetch(`/api/rates?currency=${currency}`)
      .then((r) => r.json())
      .then((r) => {
        if (!live) return
        if (r.error) setFailed(currency)
        else setOther(r)
      })
      .catch(() => live && setFailed(currency))
    return () => {
      live = false
    }
  }, [currency])

  const r = currency === 'NGN' ? ngn : other?.currency === currency ? other : null
  const usd = Number(dollars.replace(/,/g, '')) || 0
  const street = r?.street ?? null
  const headline = r?.headline ?? null
  const diff = street && headline ? usd * (street - headline) : null
  const cgQuotes = r?.quotes.filter((q) => q.source === 'coingecko') ?? []
  const names = [...new Set(cgQuotes.map((q) => q.exchange))]
  const codes = rows.length ? rows.map((x) => x.currency).sort() : ['NGN']
  const sym = (SYMBOL[currency] ?? '').trim() || currency

  const table: [string, string][] = [
    ['Listed price', headline ? `${sym}${fmtRate(headline)}` : '…'],
    ['Exchange rate', street ? `${sym}${fmtRate(street)}` : '…'],
    ['Gap today', r?.gapPct != null ? pct(r.gapPct) : '…'],
    currency === 'NGN' && gapStats ? ['Typical day, 90 days', `${num(gapStats.median, 1)}%`] : ['Exchanges quoting', names.length ? String(names.length) : '…'],
  ]

  return (
    <Section id="calculator">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[490px_1fr] lg:gap-[74px]">
          <Reveal>
            <Eyebrow icon={<CalcIcon size={12} />}>Calculator</Eyebrow>
            <h2 className="title mt-8 text-[40px] md:text-[64px]">See what you get before you sell.</h2>
            <p className="mt-7 max-w-[470px] text-[18px] leading-[1.6] text-muted">Type an amount and pick a currency. You get the figure a price app shows and the figure local exchanges are trading at.</p>
            <dl className="mt-10 border-t border-line">
              {table.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-line py-[17px]">
                  <dt className="label !text-[13px] text-muted">{k}</dt>
                  <dd className="num text-[24px] tracking-[-0.02em]">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-[14px] leading-[1.6] text-dim">Rates are traded prices. What reaches your bank also depends on the exchange&apos;s fees.</p>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="mb-5">
              <Flap text="RATE CHECK" />
            </div>
            <div className="brackets relative rounded-[4px] border border-line bg-panel p-6">
              <div className="flex items-center justify-between">
                <span className="text-[16px] font-semibold">Rate calculator</span>
                <span className="label !text-[11px] text-dim">Live rates</span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_292px]">
                <label className="block">
                  <span className="text-[13px] text-muted">You are paid (USDC or USDT)</span>
                  <input inputMode="decimal" value={dollars} onChange={(e) => setDollars(e.target.value)} className="field num mt-2 font-mono" />
                </label>
                <label className="block">
                  <span className="text-[13px] text-muted">Currency</span>
                  <span className="relative mt-2 block">
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="field appearance-none pr-9">
                      {codes.map((c) => (
                        <option key={c} value={c}>
                          USDC → {c}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
                  </span>
                </label>
              </div>
              <p className="mt-6 text-[13px] text-muted">You get, on local exchanges</p>
              <p className="num mt-1 text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] text-green">{street ? money(usd * street, currency) : '…'}</p>
              <dl className="mt-5 text-[14px]">
                {(
                  [
                    ['At the listed price', headline ? money(usd * headline, currency) : '…'],
                    ['Exchange rate', street ? `${sym}${fmtRate(street)} per dollar` : '…'],
                    ['Quoted by', names.length ? names.slice(0, 3).join(', ') + (names.length > 3 ? ` and ${names.length - 3} more` : '') : '…'],
                  ] as [string, string][]
                ).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4 border-t border-line py-[10px]">
                    <dt className="text-muted">{k}</dt>
                    <dd className="num text-right text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="num border-t border-line pt-3 text-[14px] text-muted">
                {failed === currency && !r ? (
                  <span className="text-amber">Could not read {currency} quotes just now. Pick it again in a moment.</span>
                ) : diff === null ? (
                  'Reading the rate…'
                ) : Math.abs(diff) < 0.005 ? (
                  'The two rates agree today.'
                ) : (
                  <>
                    That is <span className="font-semibold text-ink">{money(Math.abs(diff), currency)}</span> {diff > 0 ? 'more' : 'less'} than the listed price says.
                  </>
                )}
              </p>
            </div>
            <Attribution className="mt-4" extra="Listed price: simple price. Exchange rate: volume-weighted USDT quotes from exchange tickers." />
          </Reveal>
        </div>
      </Container>
    </Section>
  )
}
