/** Builds a garment's front and back as two padded sheets that meet at its outline. Rigid: it turns, it never bends. */

export const BOARD = { w: 1000, h: 1200, unit: 400, top: 120, drop: 0.42 }
const DEPTH = 0.16
/** The shape map's green channel counts up to this many units in from the outline. */
const DEEP = 120
const ROUND = 95

export type ShapeMap = { width: number; height: number; data: Uint8ClampedArray }
export type Sheet = { position: Float32Array; uv: Float32Array; index: Uint16Array }

export function buildShell(shape: ShapeMap, cols = 150): { front: Sheet; back: Sheet } {
  const cell = BOARD.w / cols
  const rows = Math.ceil(BOARD.h / cell)
  const at = (x: number, y: number, ch: number) => {
    const px = Math.min(shape.width - 1.001, Math.max(0, (x / BOARD.w) * shape.width - 0.5))
    const py = Math.min(shape.height - 1.001, Math.max(0, (y / BOARD.h) * shape.height - 0.5))
    const ix = Math.floor(px)
    const iy = Math.floor(py)
    const get = (i: number, j: number) => shape.data[((iy + j) * shape.width + ix + i) * 4 + ch]
    const u = px - ix
    const v = py - iy
    return ((get(0, 0) * (1 - u) + get(1, 0) * u) * (1 - v) + (get(0, 1) * (1 - u) + get(1, 1) * u) * v) / 255
  }
  const used = (cx: number, cy: number) => {
    for (let j = 0; j <= 4; j++)
      for (let i = 0; i <= 4; i++) if (at((cx + i / 4) * cell, (cy + j / 4) * cell, 0) > 0.05) return true
    return false
  }
  // How far the cloth stands off its middle: nothing along the outline, so front and back close with
  // no slit, then rounding up like the side of a cushion. Relaxed a little to soften its ridges.
  const stride = cols + 1
  let pad = new Float32Array(stride * (rows + 1))
  const free = new Uint8Array(pad.length)
  for (let y = 1; y < rows; y++)
    for (let x = 1; x < cols; x++) {
      const deep = at(x * cell, y * cell, 1) * DEEP - cell * 1.5
      if (deep <= 0) continue
      const t = Math.min(1, deep / ROUND)
      free[y * stride + x] = 1
      pad[y * stride + x] = Math.sin((t * Math.PI) / 2) ** 0.9
    }
  for (let n = 0; n < 10; n++) {
    const next = new Float32Array(pad.length)
    for (let k = 0; k < pad.length; k++)
      if (free[k]) next[k] = pad[k] * 0.4 + (pad[k - 1] + pad[k + 1] + pad[k - stride] + pad[k + stride]) * 0.15
    pad = next
  }

  const id = new Map<number, number>()
  const front: number[] = []
  const back: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const vertex = (gx: number, gy: number) => {
    const key = gy * (cols + 1) + gx
    const seen = id.get(key)
    if (seen !== undefined) return seen
    const x = gx * cell
    const y = gy * cell
    const lx = (x - BOARD.w / 2) / BOARD.unit
    const ly = -BOARD.drop - (y - BOARD.top) / BOARD.unit
    const p = pad[key]
    const drape = Math.sin(lx * 5.2 + ly * 1.7) * 0.02 * p
    front.push(lx, ly, p * DEPTH + drape)
    back.push(lx, ly, -p * DEPTH * 0.85 + drape)
    uv.push(x / BOARD.w, 1 - y / BOARD.h)
    id.set(key, id.size)
    return id.size - 1
  }

  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (!used(x, y)) continue
      const a = vertex(x, y)
      const b = vertex(x + 1, y)
      const c = vertex(x, y + 1)
      const d = vertex(x + 1, y + 1)
      index.push(a, c, b, b, c, d)
    }

  const flipped: number[] = []
  for (let i = 0; i < index.length; i += 3) flipped.push(index[i], index[i + 2], index[i + 1])
  const uvs = Float32Array.from(uv)
  return {
    front: { position: Float32Array.from(front), uv: uvs, index: Uint16Array.from(index) },
    back: { position: Float32Array.from(back), uv: uvs, index: Uint16Array.from(flipped) },
  }
}
