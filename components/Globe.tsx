'use client'

// A dotted globe drawn on canvas from our own land-dot grid, with labelled pins for the
// currencies where the listed price and the local exchange rate are furthest apart.
import { useEffect, useRef, useState } from 'react'

export type Pin = { lon: number; lat: number; label: string; strong?: boolean }

const RAD = Math.PI / 180

// Orthographic projection; returns null for points on the far side.
function project(lon: number, lat: number, lon0: number, lat0: number, r: number, cx: number, cy: number) {
  const l = (lon - lon0) * RAD
  const p = lat * RAD
  const p0 = lat0 * RAD
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)
  if (cosc < 0) return null
  return {
    x: cx + r * Math.cos(p) * Math.sin(l),
    y: cy - r * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)),
    depth: cosc,
  }
}

export default function Globe({ pins = [], lon0 = 22, lat0 = 12, className = '' }: { pins?: Pin[]; lon0?: number; lat0?: number; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [dots, setDots] = useState<[number, number][]>([])
  const [size, setSize] = useState(0)

  useEffect(() => {
    fetch('/land-dots.json')
      .then((r) => r.json())
      .then(setDots)
      .catch(() => {})
  }, [])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const c = canvas.current
    if (!c || !size) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = size * dpr
    c.height = size * dpr
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size, size)
    const r = size / 2 - 2
    const cx = size / 2
    const cy = size / 2

    // Sphere: lit from the upper left, falling to the canvas colour at the lower right.
    const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r)
    g.addColorStop(0, '#2f4ed0')
    g.addColorStop(0.45, '#1b2f8f')
    g.addColorStop(1, '#0a1240')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()

    // Graticule.
    ctx.strokeStyle = 'rgba(170, 195, 255, 0.10)'
    ctx.lineWidth = 1
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath()
      let started = false
      for (let lat = -90; lat <= 90; lat += 3) {
        const p = project(lon, lat, lon0, lat0, r, cx, cy)
        if (!p) { started = false; continue }
        if (started) ctx.lineTo(p.x, p.y)
        else { ctx.moveTo(p.x, p.y); started = true }
      }
      ctx.stroke()
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath()
      let started = false
      for (let lon = -180; lon <= 180; lon += 3) {
        const p = project(lon, lat, lon0, lat0, r, cx, cy)
        if (!p) { started = false; continue }
        if (started) ctx.lineTo(p.x, p.y)
        else { ctx.moveTo(p.x, p.y); started = true }
      }
      ctx.stroke()
    }

    // Land dots, dimmer and smaller toward the edge.
    for (const [lon, lat] of dots) {
      const p = project(lon, lat, lon0, lat0, r, cx, cy)
      if (!p) continue
      ctx.fillStyle = `rgba(214, 226, 255, ${0.18 + p.depth * 0.72})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.6, (size / 620) * (0.7 + p.depth * 1.0)), 0, Math.PI * 2)
      ctx.fill()
    }

    // Rim light.
    ctx.strokeStyle = 'rgba(150, 180, 255, 0.45)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }, [dots, size, lon0, lat0])

  const r = size / 2 - 2
  return (
    <div ref={wrap} className={`relative aspect-square ${className}`}>
      <div className="absolute inset-[-12%] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(76,125,255,0.42), rgba(76,125,255,0.12) 70%, transparent)' }} />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      {size > 0 &&
        pins.map((pin) => {
          const p = project(pin.lon, pin.lat, lon0, lat0, r, size / 2, size / 2)
          if (!p || p.depth < 0.15) return null
          return (
            <div key={pin.label} className="absolute" style={{ left: p.x, top: p.y }}>
              <span className={`absolute -left-[5px] -top-[5px] h-[10px] w-[10px] rounded-full ${pin.strong ? 'bg-amber' : 'bg-[#8aa9ff]'}`} />
              <span className={`pulse absolute -left-[11px] -top-[11px] h-[22px] w-[22px] rounded-full border ${pin.strong ? 'border-amber' : 'border-[#8aa9ff]'}`} style={{ animation: 'pulse-dot 2.4s ease-in-out infinite' }} />
              <span className="label num absolute left-4 top-[-11px] whitespace-nowrap rounded-[2px] border border-line bg-[rgba(5,8,23,0.85)] px-2 py-1 !text-[11px] text-ink">
                {pin.label}
              </span>
            </div>
          )
        })}
    </div>
  )
}
