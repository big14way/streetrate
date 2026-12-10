// Display helpers shared by every section.
export const SYMBOL: Record<string, string> = {
  NGN: '₦', INR: '₹', ARS: 'AR$', UAH: '₴', CZK: 'Kč ', KRW: '₩', VND: '₫', ZAR: 'R', CLP: 'CLP$', BRL: 'R$', SGD: 'S$',
  AED: 'AED ', AUD: 'A$', IDR: 'Rp', PLN: 'zł ', CAD: 'C$', HKD: 'HK$', CHF: 'CHF ', THB: '฿', MXN: 'MX$', EUR: '€',
  TRY: '₺', TWD: 'NT$', GBP: '£',
}

export const num = (n: number, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

// Whole units for currencies counted in hundreds or more, two decimals for the rest.
export const money = (n: number, currency = 'NGN') => {
  const d = Math.abs(n) >= 1000 ? 0 : 2
  return (SYMBOL[currency] ?? currency + ' ') + num(n, d)
}
export const naira = (n: number) => money(n, 'NGN')

// A rate per dollar: enough decimals to see the difference between two rates.
export const rate = (n: number) => num(n, n < 10 ? 4 : 2)
// A gap counts as wide at 2% or more, judged on the figure as shown (one decimal).
export const isWide = (gapPct: number) => Math.abs(Math.round(gapPct * 10) / 10) >= 2
export const pct = (n: number, d = 1) => `${n > 0 ? '+' : ''}${num(n, d)}%`
