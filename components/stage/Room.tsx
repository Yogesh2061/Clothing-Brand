'use client'
import { useEffect, useMemo, useState } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rig } from './rig'

const wallBump = new THREE.Vector2(0.9, 0.9)

const look = { wall: '#7d3533', key: '#ffe8cd', left: '#ff8a66', right: '#ffc58a' }
const lamps = [5, 5]

const WALL = { w: 14, h: 9, y: 0.2, z: -1.15 }

export function Room() {
  const [map, normalMap] = useLoader(THREE.TextureLoader, ['/room/plaster.webp', '/room/plaster-n.webp'])
  const target = useMemo(() => new THREE.Object3D(), [])

  useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    for (const t of [map, normalMap]) {
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
      // The wall shows the middle of a picture three times as wide as it is.
      t.repeat.set((3 * WALL.w) / 24, 1.7)
      t.offset.x = (3 * (24 - WALL.w)) / 48
    }
  }, [map, normalMap])

  useEffect(() => {
    rig.reshade = true
    rig.wake()
  }, [])

  return (
    <>
      <Wall map={map} normalMap={normalMap} />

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
      <pointLight position={[-3.2, 0.6, 2.2]} color={look.left} intensity={lamps[0]} distance={8} />
      <pointLight position={[3.6, 1.8, 1.4]} color={look.right} intensity={lamps[1]} distance={7} />
    </>
  )
}

type WallProps = { map: THREE.Texture; normalMap: THREE.Texture }

/** Nothing about the lit wall ever moves except the shadow on it, so it is painted once and reused as a plain picture. */
function Wall({ map, normalMap }: WallProps) {
  const gl = useThree((s) => s.gl)
  const [painted, setPainted] = useState<THREE.Texture>()
  const [spoilt, setSpoilt] = useState(0)

  // Phones can take the graphics card away from a page in the background, and the painting goes with it.
  useEffect(() => {
    const el = gl.domElement
    const back = () => setSpoilt((n) => n + 1)
    el.addEventListener('webglcontextrestored', back)
    return () => el.removeEventListener('webglcontextrestored', back)
  }, [gl])

  // Painted and thrown away in the same effect, so whenever React throws one away it paints another.
  useEffect(() => {
    const scene = new THREE.Scene()
    const plane = new THREE.PlaneGeometry(WALL.w, WALL.h)
    const plaster = new THREE.MeshLambertMaterial({ map, normalMap, normalScale: wallBump, color: look.wall })
    const mesh = new THREE.Mesh(plane, plaster)
    mesh.position.set(0, WALL.y, WALL.z)
    const key = new THREE.SpotLight(look.key, 420, 0, 0.33, 1, 2)
    key.position.set(0.7, 5.4, 4.6)
    key.target.position.set(0, -0.1, -0.4)
    const left = new THREE.PointLight(look.left, lamps[0], 8)
    left.position.set(-3.2, 0.6, 2.2)
    const right = new THREE.PointLight(look.right, lamps[1], 7)
    right.position.set(3.6, 1.8, 1.4)
    scene.add(mesh, key, key.target, left, right)
    const eye = new THREE.OrthographicCamera(-WALL.w / 2, WALL.w / 2, WALL.h / 2, -WALL.h / 2, 0.1, 10)
    eye.position.set(0, WALL.y, 2)

    const target = new THREE.WebGLRenderTarget(2048, 1316, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    const before = gl.getRenderTarget()
    gl.setRenderTarget(target)
    gl.render(scene, eye)
    gl.setRenderTarget(before)
    plane.dispose()
    plaster.dispose()
    setPainted(target.texture)
    rig.wake()
    return () => target.dispose()
  }, [gl, map, normalMap, spoilt])

  return (
    <group position={[0, WALL.y, WALL.z]}>
      {painted && <mesh>
        <planeGeometry args={[WALL.w, WALL.h]} />
        <meshBasicMaterial map={painted} />
      </mesh>}
      <mesh position={[0, -0.2, 0.01]} receiveShadow>
        <planeGeometry args={[5, 5]} />
        <shadowMaterial opacity={0.8} />
      </mesh>
    </group>
  )
}
