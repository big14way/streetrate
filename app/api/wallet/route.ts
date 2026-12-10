import { isAddress, readWallet } from '@/lib/solana'
import { rateFor } from '@/lib/rates'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const address = (params.get('address') ?? '').trim()
  const currency = params.get('currency') ?? 'NGN'
  if (!isAddress(address)) return Response.json({ error: 'That is not a Solana wallet address.' }, { status: 400 })
  try {
    const [wallet, rate] = await Promise.all([readWallet(address), rateFor(currency)])
    return Response.json({ address, ...wallet, rate })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}
