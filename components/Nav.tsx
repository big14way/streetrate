'use client'

import { ArrowRight } from 'lucide-react'
import { useData } from './data'
import { LiveDot, Logo } from './ui'

const LINKS = [
  { href: '#tools', label: 'Tools' },
  { href: '#calculator', label: 'Calculator' },
  { href: '#currencies', label: 'Currencies' },
  { href: '#sources', label: 'Sources' },
  { href: '#faq', label: 'Questions' },
]

export default function Nav() {
  const { rate, error } = useData()
  return (
    <header className="sticky top-0 z-50 h-[72px] border-b border-line bg-[rgba(5,8,23,0.72)] px-5 backdrop-blur-md md:px-10">
      <div className="flex h-full items-center justify-between gap-6">
        <a href="#top" className="flex items-center gap-3">
          <Logo />
          <span className="text-[18px] font-semibold tracking-[-0.02em]" style={{ fontVariationSettings: '"wdth" 110, "wght" 650' }}>
            Street Rate
          </span>
        </a>
        <nav className="hidden items-center gap-8 lg:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="text-[15px] text-muted transition-colors hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-5">
          <span className="hidden items-center gap-2 rounded-[2px] border border-line px-3 py-[7px] md:inline-flex">
            <LiveDot className={error || !rate ? '!bg-amber' : ''} />
            <span className="label text-muted">{error ? 'Rates unavailable' : rate ? 'Rates live' : 'Loading rates'}</span>
          </span>
          <a href="https://github.com/big14way/streetrate" target="_blank" rel="noreferrer" className="hidden text-[15px] text-muted transition-colors hover:text-ink sm:inline">
            GitHub
          </a>
          <a href="#wallet" className="btn-primary group inline-flex h-[47px] items-center gap-4 py-[6px] pl-5 pr-[6px] text-[15px] text-white">
            Check a wallet
            <span className="flex h-[35px] w-[35px] items-center justify-center rounded-[2px] bg-white/20">
              <ArrowRight size={15} />
            </span>
          </a>
        </div>
      </div>
    </header>
  )
}
