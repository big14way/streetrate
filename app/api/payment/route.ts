import { findPayment, isAddress } from '@/lib/solana'

export const dynamic = 'force-dynamic'

// Polled by the request screen: has a payment carrying this reference landed on Solana?
export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get('reference') ?? ''
  if (!isAddress(reference)) return Response.json({ error: 'Bad reference.' }, { status: 400 })
  try {
    return Response.json({ payment: await findPayment(reference) })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}
