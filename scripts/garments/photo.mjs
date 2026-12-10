// Turns a front and a back product photo (plain background, on a hanger) into everything the stage
// needs: cut-out colour, normal maps and a shape map. Knows nothing about files or products, so an
// admin upload can call it as it is.
import sharp from 'sharp'
import { W, H, N, SCALE, blur, clamp, smooth } from './raster.mjs'

const around = (src, r, pick) => {
  const pass = (a, step, len, lines, lineStep) => {
    const out = new Float32Array(N)
    for (let l = 0; l < lines; l++)
      for (let k = 0; k < len; k++) {
        let v = a[l * lineStep + k * step]
        for (let d = Math.max(0, k - r); d <= Math.min(len - 1, k + r); d++) v = pick(v, a[l * lineStep + d * step])
        out[l * lineStep + k * step] = v
      }
    return out
  }
  return pass(pass(src, 1, W, H, W), W, H, W, 1)
}
const shrink = (a, r) => around(a, r, Math.min)
const grow = (a, r) => around(a, r, Math.max)

/** Connected regions of `on`, as lists of pixel indexes. */
function regions(on) {
  const seen = new Uint8Array(N)
  const all = []
  for (let s = 0; s < N; s++) {
    if (!on[s] || seen[s]) continue
    const list = [s]
    seen[s] = 1
    for (let k = 0; k < list.length; k++) {
      const i = list[k], x = i % W
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < N && on[j] && !seen[j]) {
          seen[j] = 1
          list.push(j)
        }
    }
    all.push(list)
  }
  return all
}

function solve(A, b) {
  const n = b.length
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]
    ;[b[c], b[p]] = [b[p], b[c]]
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c]
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]
      b[r] -= f * b[c]
    }
  }
  const x = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]
    x[r] = s / A[r][r]
  }
  return x
}

/** Fits a smooth backdrop (it may shade from side to side) and returns how far each pixel is from it. */
function distance(rgb, frame, known, degree) {
  const terms = (x, y) => {
    const u = (x / W) * 2 - 1, v = (y / H) * 2 - 1, t = []
    for (let i = 0; i <= degree; i++) for (let j = 0; i + j <= degree; j++) t.push(u ** i * v ** j)
    return t
  }
  const n = terms(0, 0).length
  const A = Array.from({ length: n }, () => new Array(n).fill(0))
  const B = [0, 1, 2].map(() => new Array(n).fill(0))
  for (let y = 0; y < H; y += 4)
    for (let x = 0; x < W; x += 4) {
      const i = y * W + x
      if (!frame[i] || !known(x, y, i)) continue
      const t = terms(x, y)
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) A[r][c] += t[r] * t[c]
        for (let k = 0; k < 3; k++) B[k][r] += t[r] * rgb[i * 3 + k]
      }
    }
  const fit = B.map((b) => solve(A.map((r) => [...r]), b))
  const out = new Float32Array(N)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      const t = terms(x, y)
      let d = 0
      for (let k = 0; k < 3; k++) {
        let v = 0
        for (let c = 0; c < n; c++) v += fit[k][c] * t[c]
        d += (rgb[i * 3 + k] - v) ** 2
      }
      out[i] = frame[i] ? Math.sqrt(d) : 0
    }
  return out
}

async function cutOut(photo) {
  const img = sharp(photo).rotate().removeAlpha().toColourspace('srgb')
  const meta = await sharp(photo).rotate().metadata()
  const s = Math.min(W / meta.width, H / meta.height)
  const w = Math.round(meta.width * s), h = Math.round(meta.height * s)
  const small = await img.clone().resize(w, h, { fit: 'fill' }).raw().toBuffer()
  const rgb = new Float32Array(N * 3)
  const frame = new Uint8Array(N)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * W + x
      frame[i] = 1
      for (let k = 0; k < 3; k++) rgb[i * 3 + k] = small[(y * w + x) * 3 + k]
    }

  const edge = Math.round(w * 0.035)
  let d = distance(rgb, frame, (x, y) => x < edge || y < edge || x >= w - edge || y >= h - edge, 2)
  const first = d
  d = distance(rgb, frame, (x, y, i) => first[i] < 22, 4)
  const soft = blur(d, 0.9)

  const thing = new Float32Array(N)
  const bare = new Uint8Array(N)
  for (let i = 0; i < N; i++) bare[i] = soft[i] < 15 ? 1 : 0
  const isBackdrop = new Uint8Array(N)
  for (const list of regions(bare)) {
    // Backdrop reaches the picture's edge, or shows through the hanger as a clean patch.
    const open = list.some((i) => !frame[i] || i % W === 0 || i % W === w - 1 || i < W || i >= (h - 1) * W)
    const clean = list.length > 150 && list.reduce((a, i) => a + soft[i], 0) / list.length < 8
    if (open || clean) for (const i of list) isBackdrop[i] = 1
  }
  for (let i = 0; i < N; i++) thing[i] = frame[i] && !isBackdrop[i] ? 1 : 0

  // Wire hangers are thin: anything that vanishes when shrunk goes, then the real outline comes back.
  const core = grow(shrink(thing, 5), 6)
  for (let i = 0; i < N; i++) thing[i] = thing[i] && core[i] ? 1 : 0

  // Trim the blurred rim: an edge pixel stays only if it is nearer the cloth beside it than the backdrop.
  const near = grow(Float32Array.from(soft, (v, i) => v * thing[i]), 5)
  const inner = shrink(thing, 3)
  for (let i = 0; i < N; i++) if (thing[i] && !inner[i] && soft[i] < Math.min(36, near[i] * 0.3)) thing[i] = 0
  const even = blur(thing, 2.2)
  for (let i = 0; i < N; i++) thing[i] = even[i] > 0.5 ? 1 : 0

  // The gap between a sleeve and the body ends in a narrow shaded tip, too dark to pass for backdrop.
  // Climb it from the open end: each step needs clearly darker cloth close by on both sides.
  const isGap = (i) => {
    let left = 0, right = 0
    for (let d = 1; d <= 9; d++) {
      left = Math.max(left, soft[i - d])
      right = Math.max(right, soft[i + d])
    }
    return soft[i] < 130 && Math.min(left, right) > soft[i] * 1.7 + 18
  }
  let front = []
  for (let i = W * 12; i < N - W * 12; i++) if (!thing[i] && frame[i]) front.push(i)
  for (let step = 0; step < 40 && front.length; step++) {
    const next = []
    for (const i of front)
      for (const j of [i - W, i - W - 1, i - W + 1, i - 1, i + 1])
        if (thing[j] && isGap(j)) {
          thing[j] = 0
          next.push(j)
        }
    front = next
  }
  const biggest = regions(thing).sort((a, b) => b.length - a.length)[0]
  if (!biggest) throw new Error('No garment found in the photo')
  const mask = new Float32Array(N)
  let x0 = W, x1 = 0, y0 = H, y1 = 0
  for (const i of biggest) {
    mask[i] = 1
    const x = i % W, y = (i / W) | 0
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  if (x0 === 0 || y0 === 0 || x1 >= w - 1 || y1 >= h - 1) throw new Error('The garment touches the edge of the photo')
  const maskPng = await sharp(Buffer.from(mask.map((v) => v * 255)), { raw: { width: W, height: H, channels: 1 } })
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).png().toBuffer()
  return { img, s, maskPng, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } }
}

/** Lays the cut-out on the garment board, `w` wide with its hem at `bottom`. */
async function layOut(cut, { w, bottom }) {
  const h = Math.round((cut.box.h / cut.box.w) * w)
  const left = Math.round((W - w) / 2), top = bottom - h
  const { box, s } = cut
  const area = { left: Math.round(box.x / s), top: Math.round(box.y / s), width: Math.round(box.w / s), height: Math.round(box.h / s) }
  const rgb = await cut.img.clone().extract(area).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).sharpen({ sigma: 0.8 }).raw().toBuffer()
  const m = await sharp(cut.maskPng).resize(w, h, { fit: 'fill' }).extractChannel(0).raw().toBuffer()
  const color = new Float32Array(N * 3)
  const mask = new Float32Array(N)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = left + x, Y = top + y
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue
      const i = Y * W + X, o = y * w + x
      mask[i] = m[o] > 127 ? 1 : 0
      for (let c = 0; c < 3; c++) color[i * 3 + c] = rgb[o * 3 + c] / 255
    }
  return { color, mask }
}

function finish({ color, mask }) {
  // Pull the edge in and spread cloth colour outwards, so no backdrop shows round the outline.
  const solid = shrink(mask, 3)
  const bleed = new Float32Array(N * 3)
  const got = Uint8Array.from(solid)
  bleed.set(color)
  let ring = []
  for (let i = 0; i < N; i++) if (solid[i]) ring.push(i)
  for (let step = 0; step < 26; step++) {
    const next = []
    for (const i of ring)
      for (const j of [i - 1, i + 1, i - W, i + W])
        if (j >= 0 && j < N && !got[j]) {
          got[j] = 1
          bleed.set(bleed.subarray(i * 3, i * 3 + 3), j * 3)
          next.push(j)
        }
    ring = next
  }
  const alpha = blur(shrink(mask, 2), 1.1)

  const luma = new Float32Array(N)
  for (let i = 0; i < N; i++) luma[i] = bleed[i * 3] * 0.3 + bleed[i * 3 + 1] * 0.59 + bleed[i * 3 + 2] * 0.11
  const fine = blur(luma, 2.4)
  const broad = blur(luma, 11)
  const dome = blur(mask, 34)
  const height = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    if (!mask[i]) continue
    const t = clamp((dome[i] - 0.4) / 0.6)
    height[i] = 14 * (1 - (1 - t) ** 2) + clamp(fine[i] - broad[i], -0.1, 0.1) * 16
  }

  const rgba = Buffer.alloc(N * 4)
  const nrm = Buffer.alloc(N * 3)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      for (let k = 0; k < 3; k++) rgba[i * 4 + k] = clamp(bleed[i * 3 + k]) * 255
      rgba[i * 4 + 3] = smooth(0.12, 0.88, alpha[i]) * 255
      let nx = 0, ny = 0
      if (solid[i] && x && y && x < W - 1 && y < H - 1) {
        nx = -(height[i + 1] - height[i - 1]) * 0.5
        ny = -(height[i + W] - height[i - W]) * 0.5
        const ease = 1 / Math.sqrt(1 + (Math.hypot(nx, ny) / 0.8) ** 2)
        nx *= ease
        ny *= ease
      }
      const l = Math.hypot(nx, ny, 1)
      nrm[i * 3] = ((nx / l) * 0.5 + 0.5) * 255
      nrm[i * 3 + 1] = ((-ny / l) * 0.5 + 0.5) * 255
      nrm[i * 3 + 2] = ((1 / l) * 0.5 + 0.5) * 255
    }
  return { rgba, nrm, mask }
}

const DEEP = 120
/** Distance in pixels to the nearest bare pixel. */
function depth(mask) {
  const d = Float32Array.from(mask, (v) => (v ? 1e6 : 0))
  const D = Math.SQRT2
  const pass = (i, list) => {
    for (const [j, c] of list) if (d[i + j] + c < d[i]) d[i] = d[i + j] + c
  }
  const ahead = [[-1, 1], [-W, 1], [-W - 1, D], [-W + 1, D]], behind = [[1, 1], [W, 1], [W + 1, D], [W - 1, D]]
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) pass(y * W + x, ahead)
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) pass(y * W + x, behind)
  return d
}

/** { front, back } photos and their place on the 1000 x 1200 board in, { front, frontNormal, back, backNormal, shape } image buffers out. */
export async function fromPhotos({ front, back, fit }) {
  const out = {}
  const masks = {}
  // The front sets the size; the back takes the same width and hem, however its photo was framed.
  const cuts = {}
  for (const [side, photo] of Object.entries({ front, back })) {
    try {
      cuts[side] = await cutOut(photo)
    } catch (e) {
      throw Object.assign(e, { side })
    }
  }
  const { w, h } = cuts.front.box
  const k = Math.min(fit.w / w, fit.h / h) * SCALE
  const place = { w: Math.round(w * k), bottom: fit.bottom ? Math.round(fit.bottom * SCALE) : Math.round(fit.top * SCALE) + Math.round(h * k) }
  for (const side of ['front', 'back']) {
    const r = finish(await layOut(cuts[side], place))
    masks[side] = r.mask
    out[side] = await sharp(r.rgba, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 86, alphaQuality: 92, exact: true }).toBuffer()
    out[`${side}Normal`] = await sharp(r.nrm, { raw: { width: W, height: H, channels: 3 } }).resize(800, 960).webp({ quality: 86 }).toBuffer()
  }
  // Shape map: red = outline of either side, green = how deep inside that outline, up to `DEEP` units.
  const union = new Float32Array(N)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) union[y * W + x] = Math.max(masks.front[y * W + x], masks.back[y * W + (W - 1 - x)])
  const deep = depth(union)
  const shape = Buffer.alloc(N * 3)
  for (let i = 0; i < N; i++) {
    shape[i * 3] = union[i] * 255
    shape[i * 3 + 1] = clamp(deep[i] / SCALE / DEEP) * 255
  }
  out.shape = await sharp(shape, { raw: { width: W, height: H, channels: 3 } }).resize(250, 300).png().toBuffer()
  return out
}
