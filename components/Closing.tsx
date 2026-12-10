'use client'

import { useData } from './data'
import Flap from './Flap'
import Globe from './Globe'
import { Container, LiveDot, Logo, PrimaryLink, Reveal, SecondaryLink } from './ui'

const REPO = 'https://github.com/big14way/streetrate'
const COLUMNS: { head: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  { head: 'Tools', links: [{ label: 'Request', href: '#request' }, { label: 'Wallet', href: '#wallet' }, { label: 'History', href: '#history' }, { label: 'Calculator', href: '#calculator' }] },
  { head: 'Data', links: [{ label: 'Currencies', href: '#currencies' }, { label: 'Sources', href: '#sources' }, { label: 'Coingecko API', href: 'https://www.coingecko.com/en/api', external: true }] },
  { head: 'Project', links: [{ label: 'GitHub', href: REPO, external: true }, { label: 'README', href: `${REPO}#readme`, external: true }, { label: 'Questions', href: '#faq' }] },
]

export default function Closing() {
  const { rate, error } = useData()
  return (
    <>
      <section className="relative px-5 pb-[140px] pt-10 md:px-10">
        <Container>
          <Reveal>
            <div className="brackets relative overflow-hidden rounded-[4px] px-7 pb-16 pt-14 md:px-16 md:pb-20 md:pt-[72px]" style={{ background: 'linear-gradient(#0a1233 0%, #070c22 100%)', boxShadow: 'inset 0 0 0 1px var(--line)' }}>
              <div className="dots pointer-events-none absolute inset-0 opacity-60" style={{ maskImage: 'linear-gradient(90deg, black, transparent 70%)' }} />
              <div className="pointer-events-none absolute bottom-[-330px] right-[-120px] hidden w-[640px] lg:block">
                <Globe lon0={15} lat0={28} />
              </div>
              <div className="relative">
                <Flap text="CHECK YOURS" />
                <h2 className="title mt-8 max-w-[620px] text-[40px] md:text-[64px]">See your wallet in naira.</h2>
                <p className="mt-6 max-w-[420px] text-[18px] leading-[1.6] text-muted">Paste an address and get the number you can sell at. It takes a few seconds and nothing is connected.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <PrimaryLink href="#wallet">Check a wallet</PrimaryLink>
                  <SecondaryLink href={REPO} external>
                    View the code
                  </SecondaryLink>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      <footer className="overflow-hidden border-t border-line px-5 pb-8 pt-20 md:px-10">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="flex items-center gap-3">
                <Logo size={26} />
                <span className="text-[22px] font-semibold tracking-[-0.02em]" style={{ fontVariationSettings: '"wdth" 110, "wght" 650' }}>
                  Street Rate
                </span>
              </div>
              <p className="mt-5 max-w-[330px] text-[15px] leading-[1.6] text-muted">What your USDC is worth in naira at the rate you can actually sell at.</p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-[2px] border border-line px-3 py-[7px]">
                <LiveDot className={error || !rate ? '!bg-amber' : ''} />
                <span className="label text-muted">{error ? 'Rates unavailable' : rate ? `Rates live · ${new Date(rate.asOf).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'Loading rates'}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-10 sm:gap-16">
              {COLUMNS.map((c) => (
                <div key={c.head}>
                  <p className="label text-dim">{c.head}</p>
                  <ul className="mt-5 space-y-4">
                    {c.links.map((l) => (
                      <li key={l.label}>
                        <a href={l.href} {...(l.external ? { target: '_blank', rel: 'noreferrer' } : {})} className="text-[15px] text-muted transition-colors hover:text-ink">
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <p aria-hidden="true" className="display pointer-events-none mt-16 select-none whitespace-nowrap text-center text-[16vw] leading-[0.85] text-[rgba(138,169,255,0.06)] xl:text-[226px]">
            Street Rate
          </p>
          <div className="mt-10 flex flex-col justify-between gap-4 border-t border-line pt-6 text-[13.5px] leading-[1.6] text-dim md:flex-row">
            <p>Built for Long Tail, the Coingecko API hackathon on Solana.</p>
            <p className="max-w-[460px] md:text-right">
              Data by{' '}
              <a className="text-muted underline decoration-line underline-offset-2 hover:text-ink" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
                Coingecko API
              </a>
              . Street Rate reads public data and never holds money. Rates move, so check the exchange before you sell.
            </p>
          </div>
        </Container>
      </footer>
    </>
  )
}
