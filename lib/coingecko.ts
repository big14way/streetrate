// Server-only Coingecko client. The key never leaves the server.
import 'server-only'

const BASE = 'https://pro-api.coingecko.com/api/v3'

type Entry = { at: number; value: unknown }
const cache = new Map<string, Entry>()

const inFlight = new Map<string, Promise<unknown>>()
// An answer older than this is never served, however the refresh goes.
const MAX_STALE_MS = 30 * 60 * 1000

function load<T>(path: string, key: string): Promise<T> {
  // Several parts of a page ask for the same path at once; share one request.
  const running = inFlight.get(path)
  if (running) return running as Promise<T>
  const call = (async () => {
    const res = await fetch(BASE + path, {
      headers: { 'x-cg-pro-api-key': key, accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error(`Coingecko ${res.status} on ${path.split('?')[0]}`)
    const value = (await res.json()) as T
    cache.set(path, { at: Date.now(), value })
    return value
  })().finally(() => inFlight.delete(path))
  inFlight.set(path, call)
  return call
}

export async function cg<T>(path: string, ttlSeconds = 60): Promise<T> {
  const key = process.env.COINGECKO_API_KEY
  if (!key) throw new Error('COINGECKO_API_KEY is not set. Copy .env.example to .env and add your key.')
  const hit = cache.get(path)
  const age = hit ? Date.now() - hit.at : Infinity
  if (hit && age < ttlSeconds * 1000) return hit.value as T
  if (hit && age < MAX_STALE_MS) {
    // Slightly old: answer with it now and fetch a fresh copy for the next caller.
    load<T>(path, key).catch(() => {})
    return hit.value as T
  }
  return load<T>(path, key)
}

// Small TTL cache for the non-Coingecko sources, so they are not hit on every page view.
const other = new Map<string, Entry>()
const otherInFlight = new Map<string, Promise<unknown>>()
export async function cachedJson<T>(url: string, ttlSeconds: number, init?: RequestInit, timeoutMs = 8_000): Promise<T> {
  const hit = other.get(url)
  if (hit && Date.now() - hit.at < ttlSeconds * 1000) return hit.value as T
  const running = otherInFlight.get(url)
  if (running) return running as Promise<T>
  const call = (async () => {
    const res = await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) }).catch(() => null)
    if (!res || !res.ok) {
      if (hit) return hit.value as T
      throw new Error(`No answer from ${new URL(url).host}`)
    }
    const value = (await res.json()) as T
    other.set(url, { at: Date.now(), value })
    return value
  })().finally(() => otherInFlight.delete(url))
  otherInFlight.set(url, call)
  return call
}

// Wait for a slow source only this long; it keeps loading and is ready for the next request.
export function withLimit<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([work.catch(() => fallback), new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))])
}
