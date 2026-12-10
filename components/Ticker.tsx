'use client'

import { ArrowRight, ArrowLeftRight } from 'lucide-react'
import { useData } from './data'
import { isWide, pct, rate as fmtRate } from '@/lib/format'

// A moving strip of every currency: listed price against the local exchange rate.
export default function Ticker() {
  const { rows } = useData()
  const items = rows.length ? rows : []
  const strip = (hidden: boolean) => (
    <div className="flex shrink-0" aria-hidden={hidden}>
      {items.map((r) => {
        const wide = isWide(r.gapPct)
        return (
          <div key={r.currency} className="flex h-[56px] items-center gap-4 border-r border-line px-7">
            <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              USDT <ArrowRight size={13} className="text-amber" /> {r.currency}
            </span>
            <span className="label num !text-[11px] text-dim">{fmtRate(r.street)}</span>
            <span className={`label num !text-[11px] ${wide ? 'text-amber' : 'text-green'}`}>{pct(r.gapPct)}</span>
          </div>
        )
      })}
    </div>
  )
  return (
    <div className="relative flex h-[56px] border-y border-line bg-[rgba(4,7,20,0.78)]">
      <div className="relative z-10 flex shrink-0 items-center gap-2 bg-amber px-5 text-[#2b1a00]">
        <ArrowLeftRight size={14} />
        <span className="label !text-[12px]">Listed vs street</span>
      </div>
      <div className="flex-1 overflow-hidden" style={{ maskImage: 'linear-gradient(90deg, black 92%, transparent)' }}>
        {items.length > 0 && (
          <div className="marquee-track flex w-max" style={{ animation: 'marquee 60s linear infinite' }}>
            {strip(false)}
            {strip(true)}
          </div>
        )}
      </div>
      <a
        className="label hidden shrink-0 items-center border-l border-line px-5 !text-[10.5px] text-dim hover:text-ink sm:flex"
        href="https://www.coingecko.com/en/api"
        target="_blank"
        rel="noreferrer"
      >
        Data by Coingecko API
      </a>
    </div>
  )
}
