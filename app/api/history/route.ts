import { history } from '@/lib/rates'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const currency = new URL(request.url).searchParams.get('currency') ?? 'NGN'
  try {
    return Response.json(await history(currency, 90), { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}
