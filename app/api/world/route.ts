import { world, exchangeScanDate } from '@/lib/rates'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return Response.json({ rows: await world(), exchangeScanDate, asOf: new Date().toISOString() })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 })
  }
}
