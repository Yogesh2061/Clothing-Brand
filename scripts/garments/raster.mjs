// Small image toolkit for the garment builder: board size, blur and easing.
export const SCALE = 1.2
export const W = 1000 * SCALE
export const H = 1200 * SCALE
export const N = W * H

function boxH(src, dst, r) {
  const k = 1 / (2 * r + 1)
  for (let y = 0; y < H; y++) {
    const o = y * W
    let s = 0
    for (let x = -r; x <= r; x++) s += src[o + Math.min(W - 1, Math.max(0, x))]
    for (let x = 0; x < W; x++) {
      dst[o + x] = s * k
      s += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)]
    }
  }
}
function boxV(src, dst, r) {
  const k = 1 / (2 * r + 1)
  const s = new Float32Array(W)
  for (let y = -r; y <= r; y++) {
    const o = Math.min(H - 1, Math.max(0, y)) * W
    for (let x = 0; x < W; x++) s[x] += src[o + x]
  }
  for (let y = 0; y < H; y++) {
    const o = y * W
    const a = Math.min(H - 1, y + r + 1) * W
    const b = Math.max(0, y - r) * W
    for (let x = 0; x < W; x++) {
      dst[o + x] = s[x] * k
      s[x] += src[a + x] - src[b + x]
    }
  }
}
/** Gaussian-like blur, radius in garment units. */
export function blur(src, units) {
  const r = Math.max(1, Math.round((units * SCALE) / 1.7))
  let a = Float32Array.from(src)
  const b = new Float32Array(N)
  for (let i = 0; i < 3; i++) {
    boxH(a, b, r)
    boxV(b, a, r)
  }
  return a
}

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
