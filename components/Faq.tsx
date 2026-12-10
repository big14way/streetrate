'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { HelpCircle, Minus, Plus } from 'lucide-react'
import { useData } from './data'
import { Container, Eyebrow, Reveal, Section } from './ui'
import { num } from '@/lib/format'

export default function Faq() {
  const { rate, gapStats } = useData()
  const [open, setOpen] = useState(0)
  const luno = rate?.quotes.find((q) => q.source === 'coingecko')
  const items = [
    {
      q: 'Where does the exchange rate come from?',
      a: `From the Coingecko API’s exchange tickers: the price USDT last traded at against the naira on ${luno?.exchange ?? 'Luno'}, the one Nigerian exchange in Coingecko’s data with a naira pair. Quidax and Bybit P2P are shown beside it from their own listings, as second opinions. They are not part of the rate.`,
    },
    {
      q: 'Why is the listed price different?',
      a: `The listed price turns dollars into naira at a rate close to the official one. Nigerian exchanges trade stablecoins at their own rate.${gapStats ? ` Over the last ${gapStats.days} days the two were between ${num(gapStats.min, 1)}% and ${num(gapStats.max, 1)}% apart.` : ''}`,
    },
    {
      q: 'Is this the exact amount I will receive?',
      a: 'No. It is the price the coin is trading at. The exchange’s fees, and how you cash out, change the final amount.',
    },
    {
      q: 'Does Street Rate hold my money or my keys?',
      a: 'No. It reads public data. A payment request goes straight from the payer’s wallet to your address.',
    },
    {
      q: 'Who can pay a request?',
      a: 'Anyone with a Solana wallet that supports Solana Pay requests. They scan the QR code or open the link, and the wallet fills in the USDC amount.',
    },
  ]
  return (
    <Section id="faq">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[428px_1fr] lg:gap-[72px]">
          <Reveal>
            <Eyebrow icon={<HelpCircle size={12} />}>Questions</Eyebrow>
            <h2 className="title mt-8 text-[40px] md:text-[64px]">
              Questions,
              <br />
              answered.
            </h2>
            <p className="mt-7 max-w-[330px] text-[16px] leading-[1.6] text-muted">
              Something else?{' '}
              <a className="text-link" href="https://github.com/big14way/streetrate/issues" target="_blank" rel="noreferrer">
                Open an issue on GitHub
              </a>
              .
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <ul className="border-t border-line">
              {items.map((it, i) => {
                const isOpen = open === i
                return (
                  <li key={it.q} className="border-b border-line">
                    <button onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-6 py-[27px] text-left">
                      <span className="text-[20px] tracking-[-0.015em]">{it.q}</span>
                      <span className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[2px] transition-colors ${isOpen ? 'bg-blue text-white' : 'border border-line text-muted'}`}>
                        {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                          <p className="max-w-[640px] pb-7 text-[16px] leading-[1.6] text-muted">{it.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                )
              })}
            </ul>
          </Reveal>
        </div>
      </Container>
    </Section>
  )
}
