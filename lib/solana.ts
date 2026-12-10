// Reads a Solana wallet on mainnet and prices what it holds with Coingecko's onchain data.
import 'server-only'
import bs58 from 'bs58'
import { cg } from './coingecko'

// Tried in order. Set SOLANA_RPC_URL to put your own endpoint first.
const RPCS = [process.env.SOLANA_RPC_URL, 'https://api.mainnet-beta.solana.com', 'https://solana-rpc.publicnode.com'].filter((u): u is string => Boolean(u))
const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'
export const WSOL = 'So11111111111111111111111111111111111111112'
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'
const DOLLAR_COINS = new Set([USDC, USDT])

export function isAddress(s: string): boolean {
  try {
    return bs58.decode(s).length === 32
  } catch {
    return false
  }
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  let last: unknown = null
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const url of RPCS) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
          cache: 'no-store',
          signal: AbortSignal.timeout(9_000),
        })
        if (!res.ok) throw new Error(`Solana RPC ${res.status}`)
        const body = (await res.json()) as { result?: T; error?: { message: string } }
        if (body.error) throw new Error(`Solana RPC: ${body.error.message}`)
        return body.result as T
      } catch (e) {
        last = e
      }
    }
  }
  throw new Error(`Could not reach Solana just now. Try again in a moment. (${(last as Error)?.message ?? 'no answer'})`)
}

type TokenAccounts = {
  value: { account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null } } } } } }[]
}

export type Holding = {
  mint: string
  symbol: string
  name: string
  amount: number
  priceUsd: number | null
  valueUsd: number | null
  isDollarCoin: boolean
  // Share of the token's total pool liquidity this holding represents. Large means it cannot be sold near the listed price.
  shareOfLiquidityPct: number | null
  image: string | null
}

type MultiToken = {
  data: {
    attributes: {
      address: string
      name: string
      symbol: string
      image_url: string | null
      price_usd: string | null
      total_reserve_in_usd: string | null
    }
  }[]
}

const MAX_TOKENS = 60

export async function readWallet(owner: string): Promise<{ holdings: Holding[]; unpriced: number; totalUsd: number; dollarCoinsUsd: number }> {
  const [lamports, spl, spl22] = await Promise.all([
    rpc<{ value: number }>('getBalance', [owner]),
    rpc<TokenAccounts>('getTokenAccountsByOwner', [owner, { programId: TOKEN_PROGRAM }, { encoding: 'jsonParsed' }]),
    rpc<TokenAccounts>('getTokenAccountsByOwner', [owner, { programId: TOKEN_2022_PROGRAM }, { encoding: 'jsonParsed' }]),
  ])

  const amounts = new Map<string, number>()
  const sol = lamports.value / 1e9
  if (sol > 0) amounts.set(WSOL, sol)
  for (const acc of [...spl.value, ...spl22.value]) {
    const info = acc.account.data.parsed.info
    const amt = info.tokenAmount.uiAmount ?? 0
    if (amt > 0) amounts.set(info.mint, (amounts.get(info.mint) ?? 0) + amt)
  }

  // Dollar coins and SOL first, then the rest, capped so one wallet cannot fan out into hundreds of calls.
  const mints = [...amounts.keys()].sort((a, b) => Number(DOLLAR_COINS.has(b) || b === WSOL) - Number(DOLLAR_COINS.has(a) || a === WSOL)).slice(0, MAX_TOKENS)
  const info = new Map<string, MultiToken['data'][number]['attributes']>()
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30)
    try {
      const d = await cg<MultiToken>(`/onchain/networks/solana/tokens/multi/${chunk.join(',')}`, 60)
      for (const t of d.data) info.set(t.attributes.address, t.attributes)
    } catch {
      /* tokens Coingecko has no pool for stay unpriced */
    }
  }

  const holdings: Holding[] = []
  let unpriced = 0
  for (const mint of mints) {
    const amount = amounts.get(mint)!
    const t = info.get(mint)
    const priceUsd = t?.price_usd ? Number(t.price_usd) : null
    if (priceUsd === null) {
      unpriced++
      continue
    }
    const valueUsd = amount * priceUsd
    const reserve = t?.total_reserve_in_usd ? Number(t.total_reserve_in_usd) : null
    holdings.push({
      mint,
      symbol: mint === WSOL ? 'SOL' : (t?.symbol ?? mint.slice(0, 4)),
      name: mint === WSOL ? 'Solana' : (t?.name ?? 'Unknown token'),
      amount,
      priceUsd,
      valueUsd,
      isDollarCoin: DOLLAR_COINS.has(mint),
      shareOfLiquidityPct: reserve && reserve > 0 ? (valueUsd / reserve) * 100 : null,
      image: t?.image_url && t.image_url !== 'missing.png' ? t.image_url : null,
    })
  }
  holdings.sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
  unpriced += Math.max(0, amounts.size - mints.length)
  const totalUsd = holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0)
  const dollarCoinsUsd = holdings.filter((h) => h.isDollarCoin).reduce((s, h) => s + (h.valueUsd ?? 0), 0)
  return { holdings: holdings.filter((h) => (h.valueUsd ?? 0) >= 0.01), unpriced, totalUsd, dollarCoinsUsd }
}

type TokenBalance = { mint: string; owner?: string; uiTokenAmount: { uiAmount: number | null } }
type ParsedTx = { meta: { err: unknown; preTokenBalances?: TokenBalance[]; postTokenBalances?: TokenBalance[] } | null } | null

export type Payment = { signature: string; failed: boolean; receivedUsdc: number; enough: boolean }

// Looks for a transaction carrying this Solana Pay reference key, then reads it to see
// how much USDC actually reached the recipient. "Paid" is only shown when the amount is right.
export async function findPayment(reference: string, recipient: string, amountUsdc: number): Promise<Payment | null> {
  const sigs = await rpc<{ signature: string; err: unknown }[]>('getSignaturesForAddress', [reference, { limit: 1 }])
  if (!sigs.length) return null
  const signature = sigs[0].signature
  if (sigs[0].err !== null) return { signature, failed: true, receivedUsdc: 0, enough: false }
  const tx = await rpc<ParsedTx>('getTransaction', [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 255, commitment: 'confirmed' }])
  if (!tx?.meta) return null // seen but not yet readable; the page asks again
  const sum = (list?: TokenBalance[]) =>
    (list ?? []).filter((b) => b.mint === USDC && b.owner === recipient).reduce((t, b) => t + (b.uiTokenAmount.uiAmount ?? 0), 0)
  const receivedUsdc = sum(tx.meta.postTokenBalances) - sum(tx.meta.preTokenBalances)
  return { signature, failed: false, receivedUsdc, enough: receivedUsdc + 1e-6 >= amountUsdc }
}
