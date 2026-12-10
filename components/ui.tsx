'use client'

import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'

const EASE = [0.22, 1, 0.36, 1] as const

// Fade and rise into place when scrolled into view.
export function Reveal({ children, delay = 0, y = 18, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1240px] ${className}`}>{children}</div>
}

export function Section({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`relative px-5 pb-24 pt-24 md:px-10 md:pb-[130px] md:pt-[140px] ${className}`}>
      {children}
    </section>
  )
}

// Small icon tile, label and a short rule: opens every section.
export function Eyebrow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] bg-blue text-white">{icon}</span>
      <span className="label text-muted">{children}</span>
      <span className="h-px w-14 origin-left bg-line" />
    </div>
  )
}

// Headline on the left, a short lead and a link on the right.
export function SectionHead({ eyebrow, icon, title, lead, link }: { eyebrow: string; icon: ReactNode; title: ReactNode; lead?: ReactNode; link?: { href: string; label: string } }) {
  return (
    <Reveal>
      <Eyebrow icon={icon}>{eyebrow}</Eyebrow>
      <div className="mt-8 grid items-end gap-8 lg:grid-cols-[700px_1fr]">
        <h2 className="title text-[40px] text-ink md:text-[64px]">{title}</h2>
        {(lead || link) && (
          <div className="lg:justify-self-end lg:pb-2">
            {lead && <p className="max-w-[500px] text-[18px] leading-[1.6] text-muted">{lead}</p>}
            {link && <TextLink href={link.href}>{link.label}</TextLink>}
          </div>
        )}
      </div>
    </Reveal>
  )
}

export function TextLink({ href, children, external }: { href: string; children: ReactNode; external?: boolean }) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})} className="group mt-5 inline-flex items-center gap-2 text-[16px] text-link">
      {children}
      <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" />
    </a>
  )
}

// Primary button with the arrow in its own tile, as a link or a button.
export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="btn-primary group inline-flex h-[47px] items-center gap-4 py-[6px] pl-5 pr-[6px] text-[15px] text-white">
      {children}
      <span className="flex h-[35px] w-[35px] items-center justify-center rounded-[2px] bg-white/20">
        <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
      </span>
    </a>
  )
}
export function SecondaryLink({ href, children, external }: { href: string; children: ReactNode; external?: boolean }) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})} className="btn-secondary inline-flex h-[47px] items-center px-[22px] text-[15px] text-ink">
      {children}
    </a>
  )
}

// Square letter tile + label that heads each card.
export function CardTag({ letter, tone = 'blue', children }: { letter: string; tone?: 'blue' | 'green' | 'amber'; children: ReactNode }) {
  const bg = tone === 'green' ? 'bg-green text-[#04231b]' : tone === 'amber' ? 'bg-amber text-[#2b1a00]' : 'bg-[#8aa9ff] text-[#07102e]'
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-9 w-9 items-center justify-center rounded-[2px] text-[14px] font-semibold ${bg}`}>{letter}</span>
      <span className="label !text-[13px] text-ink">{children}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

export function StatusTag({ tone = 'green', children }: { tone?: 'green' | 'amber' | 'muted'; children: ReactNode }) {
  const c = tone === 'green' ? 'text-green border-green/40' : tone === 'amber' ? 'text-amber border-amber/50' : 'text-muted border-line'
  return <span className={`label inline-flex items-center rounded-[2px] border px-2 py-1 !text-[11px] ${c}`}>{children}</span>
}

export function LiveDot({ className = '' }: { className?: string }) {
  return <span className={`pulse inline-block h-[6px] w-[6px] rounded-full bg-green ${className}`} style={{ animation: 'pulse-dot 2s ease-in-out infinite' }} />
}

// Required wherever Coingecko data is shown.
export function Attribution({ extra, className = '' }: { extra?: string; className?: string }) {
  return (
    <p className={`text-[12.5px] leading-[1.5] text-dim ${className}`}>
      Data by{' '}
      <a className="text-muted underline decoration-line underline-offset-2 hover:text-ink" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
        Coingecko API
      </a>
      {extra ? `. ${extra}` : ''}
    </p>
  )
}

// Our mark: two offset bars, the listed price and the street price side by side but not level.
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="5" width="15" height="5" rx="1" fill="#8aa9ff" />
      <rect x="7" y="14" width="15" height="5" rx="1" fill="#3fe0b5" />
    </svg>
  )
}
