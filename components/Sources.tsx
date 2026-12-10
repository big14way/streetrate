'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { Coins, History, Landmark, TerminalSquare, Wallet } from 'lucide-react'
import { Container, Reveal, Section, SectionHead, StatusTag } from './ui'

const REPO = 'https://github.com/big14way/streetrate'
const TABS = [
  { key: 'Rates', path: '/api/rates?currency=NGN' },
  { key: 'Wallet', path: '/api/wallet?address=vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg' },
  { key: 'Currencies', path: '/api/world' },
]

const FEATURES = [
  { icon: Coins, title: 'Listed price', text: 'Coingecko’s price for a dollar stablecoin in each local currency.', chip: '/simple/price' },
  { icon: Landmark, title: 'Exchange quotes', text: 'What each local exchange last traded USDT at, weighted by volume.', chip: '/exchanges/{id}/tickers' },
  { icon: Wallet, title: 'Wallet tokens', text: 'Price and pool liquidity for every token a Solana wallet holds.', chip: '/onchain/networks/solana/tokens/multi' },
  { icon: History, title: 'History', text: 'Ninety days of the listed price, one point a day.', chip: '/coins/tether/market_chart' },
]

// Trim a live response so it fits the panel without changing any value in it.
function preview(value: unknown, depth = 0): unknown {
  if (Array.isArray(value)) return value.slice(0, depth === 0 ? 2 : 1).map((v) => preview(v, depth + 1))
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value).slice(0, 7)) out[k] = preview(v, depth + 1)
    return out
  }
  return value
}

export default function Sources() {
  const [tab, setTab] = useState(0)
  // The address this page is served from, so the command works wherever the app runs.
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => 'https://streetratehq.vercel.app',
  )
  const [loaded, setLoaded] = useState<{ path: string; body: string; ms: number; status: number } | null>(null)
  const [copied, setCopied] = useState(false)
  const path = TABS[tab].path

  useEffect(() => {
    let live = true
    const t0 = performance.now()
    fetch(path)
      .then(async (r) => ({ status: r.status, json: await r.json() }))
      .then(({ status, json }) => live && setLoaded({ path, status, ms: Math.round(performance.now() - t0), body: JSON.stringify(preview(json), null, 2) }))
      .catch(() => live && setLoaded({ path, status: 0, ms: 0, body: 'Could not reach the endpoint.' }))
    return () => {
      live = false
    }
  }, [path])

  const res = loaded?.path === path ? loaded : null
  const command = `curl "${origin}${path}"`
  return (
    <Section id="sources">
      <Container>
        <SectionHead
          eyebrow="Sources"
          icon={<TerminalSquare size={12} />}
          title={
            <>
              Every number
              <br />
              has a source.
            </>
          }
          lead="Rates come from the Coingecko API and balances from Solana. This page’s own endpoints are open, so any figure can be checked."
          link={{ href: `${REPO}#how-coingecko-api-is-used`, label: 'How Coingecko API is used' }}
        />
        <div className="mt-14 grid gap-10 lg:grid-cols-[717fr_497fr]">
          <Reveal>
            <div className="brackets relative rounded-[3px] border border-line bg-[rgba(8,14,40,0.7)]">
              <div className="flex items-center gap-1 border-b border-line px-4 py-3">
                {TABS.map((t, i) => (
                  <button key={t.key} onClick={() => setTab(i)} className={`rounded-[2px] px-3 py-[6px] font-mono text-[12.5px] transition-colors ${i === tab ? 'bg-[rgba(138,169,255,0.14)] text-ink' : 'text-muted hover:text-ink'}`}>
                    {t.key}
                  </button>
                ))}
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(command)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1500)
                  }}
                  className="btn-secondary ml-auto h-[32px] px-3 font-mono text-[12px] text-ink"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto px-6 py-5 font-mono text-[12.5px] leading-[1.9] text-muted">
                <span className="text-green">curl</span> <span className="text-ink">&quot;{origin}</span>
                <span className="text-amber">{path}</span>
                <span className="text-ink">&quot;</span>
              </pre>
              <div className="border-t border-line bg-[rgba(5,8,23,0.6)] px-6 py-4">
                <div className="flex items-center justify-between">
                  <span className="label !text-[11px] text-dim">Live response, shortened</span>
                  {res ? <StatusTag tone={res.status === 200 ? 'green' : 'amber'}>{res.status === 200 ? `200 OK · ${res.ms} ms` : 'No response'}</StatusTag> : <StatusTag tone="muted">Loading</StatusTag>}
                </div>
                <pre className="mt-3 h-[300px] overflow-auto font-mono text-[11.5px] leading-[1.75] text-muted">{res?.body ?? ''}</pre>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <ul className="border-t border-line">
              {FEATURES.map((f) => (
                <li key={f.title} className="flex gap-5 border-b border-line py-6">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-line bg-[rgba(13,25,64,0.45)] text-link">
                    <f.icon size={16} />
                  </span>
                  <div>
                    <h3 className="text-[20px] tracking-[-0.015em]">{f.title}</h3>
                    <p className="mt-1 text-[14.5px] leading-[1.55] text-muted">{f.text}</p>
                    <code className="mt-3 inline-block rounded-[2px] border border-line bg-[rgba(8,14,40,0.8)] px-2 py-1 font-mono text-[11.5px] text-link">{f.chip}</code>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[12.5px] text-dim">
              Data by{' '}
              <a className="text-muted underline decoration-line underline-offset-2 hover:text-ink" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
                Coingecko API
              </a>
              . Endpoint paths as called by this app.
            </p>
          </Reveal>
        </div>
      </Container>
    </Section>
  )
}
