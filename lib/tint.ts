import { useEffect, useState } from 'react'

/** The colour a product is, as a hue (0 to 360) and how strong it is (0 to 1). */
export type Tint = { hue: number; strength: number }

export const plain: Tint = { hue: 24, strength: 0.12 }

/** That colour at a chosen lightness. */
export const tone = (t: Tint, light: number) => `hsl(${Math.round(t.hue)}, ${Math.round(t.strength * 100)}%, ${Math.round(light * 100)}%)`

const BINS = 24

/** Finds the main colour among pixels (r, g, b, a, r, g, ...), ignoring greys and what is see-through. */
export function tintFrom(px: ArrayLike<number>): Tint {
  const weight = new Float64Array(BINS)
  const x = new Float64Array(BINS)
  const y = new Float64Array(BINS)
  const count = new Float64Array(BINS)
  let solid = 0
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue
    solid++
    const [r, g, b] = [px[i] / 255, px[i + 1] / 255, px[i + 2] / 255]
    const hi = Math.max(r, g, b)
    const span = hi - Math.min(r, g, b)
    if (span < 0.12) continue
    const sixth = hi === r ? ((g - b) / span + 6) % 6 : hi === g ? (b - r) / span + 2 : (r - g) / span + 4
    const k = Math.floor((sixth / 6) * BINS) % BINS
    const a = (sixth / 6) * Math.PI * 2
    weight[k] += span
    count[k]++
    x[k] += Math.cos(a) * span
    y[k] += Math.sin(a) * span
  }
  const top = weight.indexOf(Math.max(...weight))
  // Under half a percent of strong colour is a stray thread, not the colour of the thing.
  if (!solid || weight[top] / solid < 0.005) return plain
  const hue = ((Math.atan2(y[top], x[top]) * 180) / Math.PI + 360) % 360
  return { hue, strength: Math.min(0.62, Math.max(0.2, (weight[top] / count[top]) * 1.25)) }
}

const known = new Map<string, Promise<Tint>>()

function read(src: string) {
  let t = known.get(src)
  if (!t) {
    t = (async () => {
      const img = new Image()
      img.src = src
      await img.decode()
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const g = c.getContext('2d', { willReadFrequently: true })!
      g.drawImage(img, 0, 0, 64, 64)
      return tintFrom(g.getImageData(0, 0, 64, 64).data)
    })().catch(() => plain)
    known.set(src, t)
  }
  return t
}

/** Every product's colour, read from its picture. Plain until the pictures have loaded. */
export function useTints(products: { id: string; front: string }[]) {
  const [tints, setTints] = useState<Record<string, Tint>>({})
  useEffect(() => {
    let live = true
    Promise.all(products.map(async (p) => [p.id, await read(p.front)] as const)).then((all) => live && setTints(Object.fromEntries(all)))
    return () => {
      live = false
    }
  }, [products])
  return (id: string) => tints[id] ?? plain
}
