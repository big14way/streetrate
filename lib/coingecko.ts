// Server-only Coingecko client. The key never leaves the server.
import 'server-only'

const BASE = 'https://pro-api.coingecko.com/api/v3'

type Entry = { at: number; value: unknown }
const cache = new Map<string, Entry>()

const inFlight = new Map<string, Promise<unknown>>()

export async function cg<T>(path: string, ttlSeconds = 60): Promise<T> {
  const key = process.env.COINGECKO_API_KEY
  if (!key) throw new Error('COINGECKO_API_KEY is not set. Copy .env.example to .env and add your key.')
  const hit = cache.get(path)
  if (hit && Date.now() - hit.at < ttlSeconds * 1000) return hit.value as T
  // Several parts of a page ask for the same path at once; share one request.
  const running = inFlight.get(path)
  if (running) return running as Promise<T>
  const call = (async () => {
    const res = await fetch(BASE + path, {
      headers: { 'x-cg-pro-api-key': key, accept: 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) {
      // Serve the last good answer rather than fail the page on a brief upstream error.
      if (hit) return hit.value as T
      throw new Error(`Coingecko ${res.status} on ${path.split('?')[0]}`)
    }
    const value = (await res.json()) as T
    cache.set(path, { at: Date.now(), value })
    return value
  })()
  inFlight.set(path, call)
  try {
    return await call
  } finally {
    inFlight.delete(path)
  }
}

// Small TTL cache for the non-Coingecko sources, so they are not hit on every page view.
const other = new Map<string, Entry>()
export async function cachedJson<T>(url: string, ttlSeconds: number, init?: RequestInit): Promise<T> {
  const hit = other.get(url)
  if (hit && Date.now() - hit.at < ttlSeconds * 1000) return hit.value as T
  const res = await fetch(url, { ...init, cache: 'no-store' })
  if (!res.ok) {
    if (hit) return hit.value as T
    throw new Error(`${res.status} on ${new URL(url).host}`)
  }
  const value = (await res.json()) as T
  other.set(url, { at: Date.now(), value })
  return value
}
