'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { clothing, type Product } from '@/data/catalog'
import { Garment } from './Garment'
import { Camera, Drive, Turn } from './Motion'
import { Rail } from './Rail'
import { rig } from './rig'
import { Room } from './Room'
import { Sneaker } from './Sneaker'

export default function StageCanvas({ product, onReady }: { product: Product; onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [onScreen, setOnScreen] = useState(true)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.02 })
    if (box.current) io.observe(box.current)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={box} className="stage-canvas">
      <Canvas
        dpr={[1, 1.75]}
        shadows={{ type: THREE.PCFShadowMap }}
        frameloop={onScreen ? 'always' : 'never'}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: 30, position: [0, 0, 8], near: 1, far: 20 }}
        style={{ touchAction: 'pan-y' }}
      >
        <color attach="background" args={['#0a0405']} />
        <Camera kind={product.kind} />
        <Turn />
        <Suspense fallback={null}>
          <Room kind={product.kind} />
        </Suspense>
        <Drive product={product} />
        {product.kind === 'clothing' ? (
          <>
            <Rail />
            {clothing.map((p, i) => (
              <Suspense key={p.id} fallback={null}>
                <Garment product={p} index={i} />
                {p.id === product.id && <Ready onReady={onReady} />}
              </Suspense>
            ))}
          </>
        ) : (
          <Suspense fallback={null}>
            <Sneaker variant={product.variant!} />
            <Ready onReady={onReady} />
          </Suspense>
        )}
        <KeepSmooth />
      </Canvas>
    </div>
  )
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

/** Lowers the drawing resolution a step at a time when the device cannot keep up. */
function KeepSmooth() {
  const setDpr = useThree((s) => s.setDpr)
  const seen = useRef({ frames: 0, time: 0, warm: 0 })
  useFrame(({ gl }, dt) => {
    const s = seen.current
    if (dt > 0.25) return
    if ((s.warm += dt) < 2) return
    s.frames++
    s.time += dt
    if (s.time < 1.5) return
    const fps = s.frames / s.time
    s.frames = s.time = 0
    const now = gl.getPixelRatio()
    // Close up, detail matters more than speed.
    const floor = rig.zoomGoal > 1 ? 1 : 0.8
    if (fps < 48 && now > floor) setDpr(Math.max(floor, now - 0.2))
  })
  return null
}
