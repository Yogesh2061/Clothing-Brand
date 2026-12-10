const MAX = 14

const vert = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`

const frag = `precision highp float;
uniform sampler2D map;
uniform vec2 size;
uniform float ratio, time, signLit, tagLit, tagTop;
uniform vec4 drops[${MAX}];

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/* Screen to floor, so rings lie flat and shrink into the distance. */
vec2 lay(vec2 px) {
  float s = mix(0.3, 1.0, px.y / size.y);
  return vec2((px.x - size.x * 0.5) / s, -3.0 * size.y / s);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x / ratio, size.y - gl_FragCoord.y / ratio);
  vec2 p = lay(px);
  float v = px.y / size.y;
  vec2 push = vec2(0.0);
  float h = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    float age = time - drops[i].z;
    if (drops[i].w <= 0.0 || age > 4.0) continue;
    vec2 to = p - lay(drops[i].xy);
    float d = length(to);
    float q = d - age * 130.0;
    float w = drops[i].w * sin(q * 0.17) * exp(-q * q * 0.0011) * exp(-age * 1.3) * min(age * 6.0, 1.0);
    h += w;
    push += to / max(d, 1.0) * w;
  }
  float n = noise(vec2(px.x * 0.009 + time * 0.12, px.y * 0.07 - time * 0.45)) - 0.5;
  n += (noise(vec2(px.x * 0.02 - time * 0.1, px.y * 0.17 - time * 0.7)) - 0.5) * 0.5;
  vec2 from = px + push * vec2(26.0, 16.0) + vec2(n * (10.0 + 18.0 * v), n * 4.0);
  vec4 c = texture2D(map, from / size) * 0.5 + (texture2D(map, (from + vec2(0.0, 2.5)) / size) + texture2D(map, (from - vec2(0.0, 2.5)) / size)) * 0.25;
  c *= mix(signLit, tagLit, smoothstep(tagTop - 14.0, tagTop + 6.0, px.y));
  float crest = max(h, 0.0) * signLit;
  vec3 rgb = c.rgb + vec3(1.0, 0.5, 0.32) * crest * 0.38;
  gl_FragColor = vec4(rgb, clamp(c.a + crest * 0.12 + max(-h, 0.0) * 0.3, 0.0, 1.0));
}`

type Glyphs = { text: string; x: number; base: number; font: string }[]
export type Mirror = { sign: Glyphs; tag: Glyphs; tagTop: number }

/** Water over the hero floor: reflects the words above it, and rings spread from wherever it is touched. Null if WebGL is missing. */
export function makeWater(canvas: HTMLCanvasElement, read: () => Mirror, still: boolean) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(program, 0, 'a')
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0)
  const u = (name: string) => gl.getUniformLocation(program, name)
  const at = { size: u('size'), ratio: u('ratio'), time: u('time'), signLit: u('signLit'), tagLit: u('tagLit'), tagTop: u('tagTop'), drops: u('drops') }
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)

  const drops = new Float32Array(MAX * 4)
  const born = performance.now()
  const now = () => (performance.now() - born) / 1000
  let slot = 0
  let nextRain = 2.4
  let raf = 0

  const drop = (x: number, y: number, strength: number) => {
    drops.set([x, y, now(), strength], slot * 4)
    slot = (slot + 1) % MAX
  }

  const fit = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    canvas.width = w
    canvas.height = h
    gl.viewport(0, 0, w, h)
    const m = read()
    const page = document.createElement('canvas')
    page.width = w
    page.height = h
    const g = page.getContext('2d')!
    g.scale(1, -1)
    const write = (list: Glyphs, top: string, low: string, from: number, to: number) => {
      const paint = g.createLinearGradient(0, -from, 0, -to)
      paint.addColorStop(0, top)
      paint.addColorStop(1, low)
      g.fillStyle = paint
      for (const l of list) {
        g.font = l.font
        g.fillText(l.text, l.x, -l.base)
      }
    }
    write(m.sign, 'rgb(255 154 104 / 0.75)', 'rgb(255 110 70 / 0)', 0, h * 0.62)
    g.globalCompositeOperation = 'lighter'
    g.shadowColor = 'rgb(60 200 235 / 0.8)'
    g.shadowBlur = 16
    write(m.tag, 'rgb(140 232 250 / 0.6)', 'rgb(90 210 240 / 0.04)', m.tagTop, h)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page)
    gl.uniform2f(at.size, w, h)
    gl.uniform1f(at.ratio, 1)
    gl.uniform1f(at.tagTop, m.tagTop)
    paint()
  }
  const ease = (t: number) => Math.min(1, Math.max(0, t))
  const paint = () => {
    const t = now()
    gl.uniform1f(at.time, t)
    gl.uniform1f(at.signLit, still ? 1 : ease((t - 0.7) / 0.9))
    gl.uniform1f(at.tagLit, still ? 1 : ease((t - 1.7) / 1.2))
    gl.uniform4fv(at.drops, drops)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const tick = () => {
    const t = now()
    if (t > nextRain) {
      nextRain = t + 0.5 + Math.random() * 0.9
      drop(Math.random() * canvas.width, canvas.height * (0.12 + Math.random() * 0.8), 0.5 + Math.random() * 0.4)
    }
    paint()
    raf = requestAnimationFrame(tick)
  }
  return {
    fit,
    drop: still ? () => {} : drop,
    run(on: boolean) {
      cancelAnimationFrame(raf)
      if (on && !still) raf = requestAnimationFrame(tick)
    },
    end() {
      cancelAnimationFrame(raf)
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}
