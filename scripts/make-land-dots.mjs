// Builds public/land-dots.json: an even grid of points that fall on land, for the dotted globe.
// Land outlines are Natural Earth 1:110m (public domain) from the world-atlas package.
// Run: node scripts/make-land-dots.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoContains } from 'd3-geo'

const topo = JSON.parse(readFileSync('node_modules/world-atlas/land-110m.json', 'utf8'))
const land = feature(topo, topo.objects.land)
const STEP = 1.9
const dots = []
for (let lat = -58; lat <= 82; lat += STEP) {
  const lonStep = STEP / Math.max(0.2, Math.cos((lat * Math.PI) / 180))
  for (let lon = -180; lon < 180; lon += lonStep) {
    if (geoContains(land, [lon, lat])) dots.push([Math.round(lon * 10) / 10, Math.round(lat * 10) / 10])
  }
}
writeFileSync('public/land-dots.json', JSON.stringify(dots))
console.log(dots.length, 'dots')
