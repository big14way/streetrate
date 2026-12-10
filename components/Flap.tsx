'use client'

// Split-flap lettering: one tile per character. A tile turns over whenever its character changes.
export default function Flap({ text, width, align = 'left', tone = 'amber', small = false, stagger = 28 }: { text: string; width?: number; align?: 'left' | 'right'; tone?: 'amber' | 'green' | 'ink'; small?: boolean; stagger?: number }) {
  const padded = width ? (align === 'right' ? text.padStart(width, ' ') : text.padEnd(width, ' ')).slice(0, width) : text
  const color = tone === 'green' ? 'var(--green)' : tone === 'ink' ? 'var(--ink)' : 'var(--amber)'
  return (
    <span className="inline-flex gap-[3px]" style={{ perspective: 300 }} aria-label={text.trim()} role="text">
      {[...padded].map((ch, i) => (
        <span
          key={`${i}-${ch}`}
          aria-hidden="true"
          className="flap flap-turn"
          style={{ color, animationDelay: `${i * stagger}ms`, animationFillMode: 'backwards', ...(small ? { width: 19, height: 28, fontSize: 18 } : {}) }}
        >
          {ch === ' ' ? '' : ch}
        </span>
      ))}
    </span>
  )
}
