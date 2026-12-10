import { rateFor } from '@/lib/rates'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const currency = new URL(request.url).searchParams.get('currency') ?? 'NGN'
  try {
    return Response.json(await rateFor(currency))
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 })
  }
}
