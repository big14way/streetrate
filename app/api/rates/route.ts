import { after } from 'next/server'
import { rateFor, warmExtraQuotes } from '@/lib/rates'

export const dynamic = 'force-dynamic'
export const maxDuration = 40

export async function GET(request: Request) {
  const currency = new URL(request.url).searchParams.get('currency') ?? 'NGN'
  try {
    const view = await rateFor(currency)
    // The rate does not wait for slow second-opinion sources; they finish after the response and are ready for the next one.
    after(() => warmExtraQuotes(currency))
    return Response.json(view, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=600' } })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 })
  }
}
