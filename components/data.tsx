'use client'

// Loads today's rates, the 90-day history and the all-currency table once, for every section.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Quote = { exchange: string; exchangeId: string; pair: string; price: number; volumeUsd: number; at: string | null; source: 'coingecko' | 'exchange-public-api' }
export type Rate = { currency: string; headline: number; street: number | null; gapPct: number | null; quotes: Quote[]; asOf: string }
export type Point = { date: string; headline: number; street: number | null }
export type WorldRow = { currency: string; headline: number; street: number; gapPct: number; exchanges: number; volumeUsd: number }
export type GapStats = { min: number; max: number; median: number; days: number }

type Data = {
  rate: Rate | null
  points: Point[]
  streetSource: string | null
  rows: WorldRow[]
  gapStats: GapStats | null
  error: string | null
}

const Ctx = createContext<Data>({ rate: null, points: [], streetSource: null, rows: [], gapStats: null, error: null })
export const useData = () => useContext(Ctx)

export function DataProvider({ children }: { children: ReactNode }) {
  const [rate, setRate] = useState<Rate | null>(null)
  const [points, setPoints] = useState<Point[]>([])
  const [streetSource, setStreetSource] = useState<string | null>(null)
  const [rows, setRows] = useState<WorldRow[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const get = (url: string) => fetch(url).then((r) => r.json())
    const loadRate = () =>
      get('/api/rates?currency=NGN')
        .then((r) => (r.error ? setError(r.error) : (setRate(r), setError(null))))
        .catch((e) => setError((e as Error).message))
    loadRate()
    get('/api/history?currency=NGN')
      .then((h) => {
        setPoints(h.points ?? [])
        setStreetSource(h.streetSource ?? null)
      })
      .catch(() => {})
    get('/api/world')
      .then((w) => setRows(w.rows ?? []))
      .catch(() => {})
    const timer = setInterval(loadRate, 60_000)
    return () => clearInterval(timer)
  }, [])

  const gapStats = useMemo<GapStats | null>(() => {
    const g = points.filter((p) => p.street).map((p) => ((p.street as number) / p.headline - 1) * 100)
    if (!g.length) return null
    const s = [...g].sort((a, b) => a - b)
    return { min: s[0], max: s[s.length - 1], median: s[Math.floor(s.length / 2)], days: g.length }
  }, [points])

  return <Ctx.Provider value={{ rate, points, streetSource, rows, gapStats, error }}>{children}</Ctx.Provider>
}
