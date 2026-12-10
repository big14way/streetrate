import { world, exchangeScanDate } from '@/lib/rates'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return Response.json(
      { rows: await world(), exchangeScanDate, asOf: new Date().toISOString() },
      { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=1800' } },
    )
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}
