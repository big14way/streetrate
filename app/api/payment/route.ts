import { findPayment, isAddress } from '@/lib/solana'

export const dynamic = 'force-dynamic'

// Polled by the request screen: has the USDC for this request reached the recipient on Solana?
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams
  const reference = q.get('reference') ?? ''
  const recipient = q.get('recipient') ?? ''
  const amount = Number(q.get('amount'))
  if (!isAddress(reference) || !isAddress(recipient) || !(amount > 0)) return Response.json({ error: 'Bad request.' }, { status: 400 })
  try {
    return Response.json({ payment: await findPayment(reference, recipient, amount) })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}
