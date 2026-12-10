import { rateFor } from '@/lib/rates'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const currency = new URL(request.url).searchParams.get('currency') ?? 'NGN'
  try {
    return Response.json(await rateFor(currency), { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=600' } })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 })
  }
}
