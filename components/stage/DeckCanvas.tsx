'use client'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Product } from '@/data/catalog'
import { useProducts } from '@/components/shop/Shop'
import { tone, type Tint } from '@/lib/tint'
import { calm, Drive, restOf } from './Motion'
import { rig } from './rig'
import { PhotoShoe, Sneaker, TOP } from './Sneaker'
import { Ready, Reflections, Stage3D } from './Stage3D'

type Props = { product: Product; tintOf: (id: string) => Tint; onReady: () => void }

/** A record player with a sneaker on it. The record is pressed in the shoe's colour, and so is the room. */
export default function DeckCanvas({ product, tintOf, onReady }: Props) {
  // The pair on the deck. A newly picked one waits here until the old one has been lifted off.
  const [shown, setShown] = useState(product)
  const wall = tintOf(product.id)
  return (
    <Stage3D kind="sneakers">
      <Reflections strength={0.26} />
      <Suspense fallback={null}>
        <Backdrop tint={wall} />
      </Suspense>
      <Drive product={shown} />
      <Deck />
      <Swap shown={shown} next={product} tint={tintOf(shown.id)} onSwap={setShown} onReady={onReady} />
    </Stage3D>
  )
}

const backdrop = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform sampler2D map; uniform vec3 tint; varying vec2 vUv;
    void main(){
      float plaster = texture2D(map, vUv * vec2(1.5, .75)).r;
      vec2 d = (vUv - vec2(.5, .66)) * vec2(1.7, 1.75);
      float pool = exp(-dot(d, d) * 5.);
      gl_FragColor = vec4(tint * (.04 + pool * 1.5) * mix(.5, 1.35, plaster), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

/** The wall and the lamps. Changing colour only changes numbers, so it costs nothing. */
function Backdrop({ tint }: { tint: Tint }) {
  const plaster = useLoader(THREE.TextureLoader, '/room/plaster.webp')
  const lamp = useRef<THREE.PointLight>(null)
  const goal = useMemo(() => new THREE.Color(tone(tint, 0.27)), [tint])
  const key = useMemo(() => new THREE.Object3D(), [])
  const uniforms = useMemo(() => {
    plaster.wrapS = plaster.wrapT = THREE.MirroredRepeatWrapping
    return { map: { value: plaster }, tint: { value: new THREE.Color('#1a1a1a') } }
  }, [plaster])
  useEffect(() => {
    rig.reshade = true
    rig.wake()
  }, [goal])
  useFrame(({ invalidate }, dt) => {
    const c = uniforms.tint.value
    const off = Math.abs(c.r - goal.r) + Math.abs(c.g - goal.g) + Math.abs(c.b - goal.b)
    if (off < 0.002) return
    c.lerp(goal, calm() ? 1 : 1 - Math.exp(-5 * Math.min(dt, 1 / 30)))
    lamp.current?.color.copy(c).multiplyScalar(2)
    invalidate()
  })
  return (
    <>
      <mesh position={[0, -1.4, -3.2]}>
        <planeGeometry args={[22, 11]} />
        <shaderMaterial args={[backdrop]} uniforms={uniforms} />
      </mesh>
      <primitive object={key} position={[0, -0.6, 0]} />
      <spotLight
        position={[1, 5.4, 4.2]}
        target={key}
        color="#fff4e6"
        intensity={360}
        angle={0.42}
        penumbra={1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.002}
        shadow-normalBias={0.02}
        shadow-radius={5}
        shadow-camera-near={3}
        shadow-camera-far={12}
      />
      <pointLight ref={lamp} position={[-3, 0.9, 1.6]} intensity={26} distance={9} />
      <pointLight position={[3.2, 1.6, -1.6]} color="#ffe2c4" intensity={14} distance={8} />
    </>
  )
}

const steel = { color: '#c4c1bc', metalness: 1, roughness: 0.3, envMapIntensity: 3.5 } as const
const PLATTER = 1.88
const DOTS = 120

/** The turntable: body, platter with its strobe dots, and the arm. */
function Deck() {
  const platter = useRef<THREE.Group>(null)
  const dots = useRef<THREE.InstancedMesh>(null)
  const body = useMemo(() => new RoundedBoxGeometry(4.5, 0.42, 4.1, 4, 0.1), [])
  useEffect(() => {
    const at = new THREE.Matrix4()
    for (let i = 0; i < DOTS; i++) {
      const a = (i / DOTS) * Math.PI * 2
      dots.current?.setMatrixAt(i, at.makeTranslation(Math.cos(a) * PLATTER, -0.075, Math.sin(a) * PLATTER))
    }
    if (dots.current) dots.current.instanceMatrix.needsUpdate = true
    rig.wake()
  }, [])
  useFrame(() => {
    if (platter.current) platter.current.rotation.y = rig.yaw
  })
  return (
    <group position={[0, TOP, 0]}>
      <mesh geometry={body} position={[0, -0.36, 0]} receiveShadow castShadow>
        <meshStandardMaterial color="#1b1a1c" metalness={0.35} roughness={0.5} envMapIntensity={1.6} />
      </mesh>
      {/* The stand it sits on. */}
      <mesh position={[0, -2.1, 0]}>
        <boxGeometry args={[4.1, 3.1, 3.6]} />
        <meshStandardMaterial color="#0c0b0c" roughness={0.9} />
      </mesh>
      <group ref={platter}>
        <mesh position={[0, -0.09, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[PLATTER, PLATTER, 0.13, 96]} />
          <meshStandardMaterial {...steel} color="#57555a" />
        </mesh>
        <instancedMesh ref={dots} args={[undefined, undefined, DOTS]} frustumCulled={false}>
          <sphereGeometry args={[0.02, 8, 6]} />
          <meshBasicMaterial color="#ffe2b0" toneMapped={false} />
        </instancedMesh>
      </group>
      {/* Strobe lamp and start button, front left. */}
      <mesh position={[-1.9, -0.1, 1.55]} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.14, 24]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[-1.9, -0.02, 1.55]}>
        <sphereGeometry args={[0.065, 20, 12]} />
        <meshBasicMaterial color="#ff5a3c" toneMapped={false} />
      </mesh>
      {/* Pitch slider, front right. */}
      <mesh position={[2.04, -0.145, 1.2]}>
        <boxGeometry args={[0.05, 0.01, 1.1]} />
        <meshBasicMaterial color="#050505" />
      </mesh>
      <mesh position={[2.04, -0.11, 1.32]} castShadow>
        <boxGeometry args={[0.2, 0.08, 0.11]} />
        <meshStandardMaterial {...steel} />
      </mesh>
    </group>
  )
}

const ON = -0.225
const OFF = 0.2

function Arm({ busy }: { busy: React.RefObject<boolean> }) {
  const arm = useRef<THREE.Group>(null)
  const tube = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, -0.45], [0, 0, 0.2], [0.07, 0.02, 0.9], [0.05, 0, 1.5], [0, -0.07, 1.86]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 40, 0.03, 12),
    [],
  )
  useFrame(({ invalidate }, dt) => {
    const g = arm.current
    if (!g) return
    const left = (busy.current ? OFF : ON) - g.rotation.y
    if (Math.abs(left) < 0.002) return
    g.rotation.y += left * (calm() ? 1 : 1 - Math.exp(-9 * Math.min(dt, 1 / 30)))
    rig.reshade = true
    invalidate()
  })
  return (
    <group position={[1.87, TOP + 0.2, -1.4]}>
      <mesh position={[0, -0.2, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.28, 0.3, 40]} />
        <meshStandardMaterial {...steel} color="#8b898c" />
      </mesh>
      <group ref={arm} rotation={[0, OFF, 0]}>
        <mesh geometry={tube} castShadow>
          <meshStandardMaterial {...steel} />
        </mesh>
        <mesh position={[0, 0, -0.42]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.24, 28]} />
          <meshStandardMaterial {...steel} color="#8b898c" />
        </mesh>
        <mesh position={[0, -0.1, 1.96]} rotation={[0, -0.25, 0]} castShadow>
          <boxGeometry args={[0.14, 0.07, 0.26]} />
          <meshStandardMaterial color="#171617" roughness={0.5} />
        </mesh>
      </group>
    </group>
  )
}

const FAR = 7.5

type SwapProps = { shown: Product; next: Product; tint: Tint; onSwap: (p: Product) => void; onReady: () => void }

/** The record and the pair on it. Picking another lifts this one off one side and brings the new one in from the other, once it has loaded. */
function Swap({ shown, next, tint, onSwap, onReady }: SwapProps) {
  const { sneakers } = useProducts()
  const slide = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const busy = useRef(true)
  const now = useRef({ x: 0, v: 0, dir: 1, at: 'first' as 'first' | 'rest' | 'out' | 'away' | 'in' })

  const arrive = useCallback(() => {
    const s = now.current
    if (s.at === 'first' || calm()) s.at = 'rest'
    else if (s.at === 'away') Object.assign(s, { x: s.dir * FAR, v: 0, at: 'in' })
    onReady()
    rig.wake()
  }, [onReady])

  useEffect(() => rig.wake(), [next])

  useFrame(({ invalidate }, frame) => {
    const s = now.current
    const dt = Math.min(frame, 1 / 30)
    if (next.id !== shown.id && (s.at === 'rest' || s.at === 'in')) {
      s.dir = sneakers.indexOf(next) < sneakers.findIndex((p) => p.id === shown.id) ? -1 : 1
      s.v = 0
      s.at = 'out'
      if (calm()) {
        s.at = 'away'
        s.x = 0
        onSwap(next)
      }
    }
    if (s.at === 'out') {
      // Changed back before it left.
      if (next.id === shown.id) s.at = 'in'
      else {
        s.v -= s.dir * 70 * dt
        s.x += s.v * dt
        if (Math.abs(s.x) > FAR) {
          s.at = 'away'
          onSwap(next)
        }
      }
    } else if (s.at === 'in') {
      s.v += (-s.x * 70 - s.v * 16) * dt
      s.x += s.v * dt
      if (Math.abs(s.x) + Math.abs(s.v) < 0.004) {
        s.x = 0
        s.at = 'rest'
      }
    }
    busy.current = s.at !== 'rest' && s.at !== 'first' && Math.abs(s.x) + Math.abs(s.v) > 0.15
    if (s.at === 'out' || s.at === 'in') {
      rig.reshade = true
      invalidate()
    }
    if (slide.current) {
      slide.current.visible = s.at !== 'away'
      slide.current.position.set(s.x, Math.min(0.5, Math.abs(s.x) * 0.6), 0)
    }
    if (spin.current) spin.current.rotation.y = rig.yaw
  })

  return (
    <>
      <group ref={slide}>
        <group ref={spin}>
          <Record name={shown.name} rest={restOf(shown)} tint={tint} />
          <Suspense fallback={null} key={shown.variant ? 'model' : shown.id}>
            {shown.variant ? <Sneaker variant={shown.variant} /> : <PhotoShoe art={shown.art!} />}
            <Ready key={shown.id} onReady={arrive} />
          </Suspense>
        </group>
        <Sheen />
      </group>
      <Arm busy={busy} />
    </>
  )
}

const RECORD = 1.74
const canvas = (size: number) => {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return c
}

/** Coloured vinyl, with the name printed round the edge where the shoe does not cover it. */
function Record({ name, rest, tint }: { name: string; rest: number; tint: Tint }) {
  const face = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas(1536))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [])
  useEffect(() => () => face.dispose(), [face])

  useEffect(() => {
    let live = true
    const family = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif'
    const font = (px: number) => `800 ${px}px ${family}`
    const draw = () => {
      if (!live) return
      const c = face.image as HTMLCanvasElement
      const g = c.getContext('2d')!
      const r = c.width / 2
      g.setTransform(1, 0, 0, 1, r, r)
      g.fillStyle = tone(tint, 0.24)
      g.fillRect(-r, -r, 2 * r, 2 * r)
      // Grooves, left out where the name goes.
      for (let k = 0.3; k < 0.985; k += 0.0065) {
        if (k > 0.755 && k < 0.945) continue
        g.beginPath()
        g.arc(0, 0, r * k, 0, Math.PI * 2)
        g.strokeStyle = `rgb(0 0 0 / ${0.16 + 0.16 * Math.abs(Math.sin(k * 61))})`
        g.lineWidth = r * 0.0035
        g.stroke()
      }
      g.beginPath()
      g.arc(0, 0, r * 0.28, 0, Math.PI * 2)
      g.fillStyle = '#f3e9dc'
      g.fill()

      g.font = font(r * 0.175)
      g.fillStyle = '#f3e9dc'
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      const letters = [...`${name.toUpperCase()}   `]
      const widths = letters.map((l) => g.measureText(l).width)
      const once = widths.reduce((a, b) => a + b, 0)
      const round = 2 * Math.PI * r * 0.79
      const times = Math.max(1, Math.round(round / once))
      const stretch = (2 * Math.PI) / (once * times)
      // Reads upright from the front, with one name centred there when the record comes to rest.
      let a = (g.measureText(name.toUpperCase()).width * stretch) / 2 + rest - Math.PI / 2
      for (let i = 0; i < times; i++)
        letters.forEach((l, k) => {
          a -= (widths[k] * stretch) / 2
          g.save()
          g.rotate(a)
          g.translate(0, r * 0.915)
          // A name too long for one lap is squeezed to fit.
          g.scale(Math.min(1, round / (once * times)), 1)
          g.fillText(l, 0, 0)
          g.restore()
          a -= (widths[k] * stretch) / 2
        })
      face.needsUpdate = true
      rig.wake()
    }
    document.fonts.load(font(40)).then(draw, draw)
    return () => {
      live = false
    }
  }, [face, name, rest, tint])

  return (
    <mesh position={[0, TOP - 0.012, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[RECORD, RECORD, 0.024, 128]} />
      <meshStandardMaterial attach="material-0" color={tone(tint, 0.1)} roughness={0.4} />
      <meshStandardMaterial attach="material-1" map={face} roughness={0.42} envMapIntensity={1.4} />
      <meshBasicMaterial attach="material-2" color="#000" />
    </mesh>
  )
}

/** The wedge of light on vinyl. It stays with the lamp while the record turns under it. */
function Sheen() {
  const map = useMemo(() => {
    const c = canvas(512)
    const g = c.getContext('2d')!
    const wedge = g.createConicGradient(0.5, 256, 256)
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2
      const glow = Math.pow(Math.max(0, Math.cos(a * 2)), 14)
      wedge.addColorStop(i / 64, `rgb(255 255 255 / ${(glow * 0.3).toFixed(3)})`)
    }
    g.fillStyle = wedge
    g.beginPath()
    g.arc(256, 256, 254, 0, Math.PI * 2)
    g.arc(256, 256, 72, 0, Math.PI * 2, true)
    g.fill()
    return new THREE.CanvasTexture(c)
  }, [])
  useEffect(() => () => map.dispose(), [map])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, TOP + 0.004, 0]}>
      <circleGeometry args={[RECORD, 96]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}
