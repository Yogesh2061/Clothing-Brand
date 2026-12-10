'use client'
import { useEffect, useMemo } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Kind } from '@/data/catalog'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const wallBump = new THREE.Vector2(0.9, 0.9)

const looks = {
  clothing: { wall: '#7d3533', key: '#ffe8cd', left: '#ff8a66', right: '#ffc58a', env: 0.07 },
  sneakers: { wall: '#2c5561', key: '#e8f6ff', left: '#4fb4d8', right: '#bfe6ff', env: 0.22 },
} as const

export function Room({ kind }: { kind: Kind }) {
  const look = looks[kind]
  const [map, normalMap] = useLoader(THREE.TextureLoader, ['/room/plaster.webp', '/room/plaster-n.webp'])
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const target = useMemo(() => new THREE.Object3D(), [])

  useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    for (const t of [map, normalMap]) {
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
      t.repeat.set(3, 1.7)
    }
  }, [map, normalMap])

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    pmrem.dispose()
    return () => {
      scene.environment = null
      env.dispose()
    }
  }, [gl, scene])
  useEffect(() => {
    scene.environmentIntensity = look.env
  }, [scene, look])

  return (
    <>
      <mesh position={[0, 0.2, -1.15]} receiveShadow>
        <planeGeometry args={[24, 9]} />
        <meshLambertMaterial map={map} normalMap={normalMap} normalScale={wallBump} color={look.wall} />
      </mesh>

      <primitive object={target} position={[0, -0.1, -0.4]} />
      <spotLight
        position={[0.7, 5.4, 4.6]}
        target={target}
        color={look.key}
        intensity={420}
        angle={0.33}
        penumbra={1}
        decay={2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0025}
        shadow-normalBias={0.02}
        shadow-radius={6}
        shadow-camera-near={3}
        shadow-camera-far={10}
      />
      {/* A low lamp from the left, so folds have a lit side and a dark side. */}
      <pointLight position={[-3.2, 0.6, 2.2]} color={look.left} intensity={kind === 'sneakers' ? 14 : 5} distance={8} />
      <pointLight position={[3.6, 1.8, 1.4]} color={look.right} intensity={kind === 'sneakers' ? 12 : 5} distance={7} />
      <Dust />
    </>
  )
}

function Dust({ count = 70 }: { count?: number }) {
  const { geometry, material } = useMemo(() => {
    const p = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) p.set([(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4.4, Math.random() * 2.2 - 0.4], i * 3)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(p, 3))
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(1, '#fff0')
    g.fillStyle = grad
    g.fillRect(0, 0, 32, 32)
    const material = new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(c), size: 0.026, color: '#ffd9a8', transparent: true, opacity: 0.4,
      depthWrite: false, blending: THREE.AdditiveBlending,
    })
    return { geometry, material }
  }, [count])

  useFrame(({ clock }, dt) => {
    const p = geometry.attributes.position as THREE.BufferAttribute
    const t = clock.elapsedTime
    for (let i = 0; i < count; i++) {
      let y = p.getY(i) - dt * 0.035
      if (y < -2.3) y = 2.3
      p.setY(i, y)
      p.setX(i, p.getX(i) + Math.sin(t * 0.4 + i) * dt * 0.03)
    }
    p.needsUpdate = true
  })
  return <points geometry={geometry} material={material} />
}
