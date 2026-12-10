'use client'
import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Kind } from '@/data/catalog'
import { Camera, Turn } from './Motion'
import { rig } from './rig'

/** As sharp as the screen allows, up to a total a laptop's built-in graphics can fill sixty times a second, or whatever ran well earlier in this visit. */
const sharpness = () =>
  Math.min(window.devicePixelRatio, 1.75, learned ?? Infinity, Math.max(1, Math.sqrt(1_300_000 / (window.innerWidth * window.innerHeight))))
let learned: number | undefined

/** The drawing surface the rail and the deck share: camera, hands-on turning, and drawing only while something moves. */
export function Stage3D({ kind, children }: { kind: Kind; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [onScreen, setOnScreen] = useState(true)
  const [dpr, setDpr] = useState(sharpness)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.02 })
    if (box.current) io.observe(box.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (onScreen) rig.wake()
  }, [onScreen])

  return (
    <div ref={box} className="stage-canvas">
      <Canvas
        dpr={dpr}
        shadows={{ type: THREE.PCFShadowMap }}
        frameloop={onScreen ? 'demand' : 'never'}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: 30, position: [0, 0, 8], near: 1, far: 24 }}
        style={{ touchAction: 'pan-y' }}
      >
        <color attach="background" args={['#0a0405']} />
        <Camera kind={kind} />
        <Turn />
        {children}
        <KeepSmooth dpr={dpr} setDpr={setDpr} />
      </Canvas>
    </div>
  )
}

/** Something for metal to reflect. */
export function Reflections({ strength }: { strength: number }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = strength
    pmrem.dispose()
    rig.wake()
    return () => {
      scene.environment = null
      env.dispose()
    }
  }, [gl, scene, strength])
  return null
}

/** Put inside a Suspense boundary: says when everything beside it has loaded. */
export function Ready({ onReady, then }: { onReady: () => void; then?: () => void }) {
  useEffect(() => {
    onReady()
    rig.reshade = true
    rig.wake()
    const t = setTimeout(() => then?.(), 900)
    return () => clearTimeout(t)
  }, [onReady]) // `then` only ever sets the same flag.
  return null
}

/** Lowers the drawing resolution a step at a time when the device cannot keep up. */
function KeepSmooth({ dpr, setDpr }: { dpr: number; setDpr: (n: number) => void }) {
  const seen = useRef({ frames: 0, time: 0, warm: 0 })
  useFrame((_, dt) => {
    const s = seen.current
    // A long gap means the stage was resting, not struggling.
    if (dt > 0.12) return
    if ((s.warm += dt) < 1.2) return
    s.frames++
    s.time += dt
    if (s.time < 0.8) return
    const fps = s.frames / s.time
    s.frames = s.time = 0
    // Close up, detail matters more than speed.
    const floor = rig.zoomGoal > 1 ? 1 : 0.8
    if (fps >= 50 || dpr <= floor) return
    learned = Math.max(floor, dpr - 0.15)
    setDpr(learned)
  })
  return null
}
