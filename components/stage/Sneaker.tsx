'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { rig } from './rig'

const TOP = -0.78

export function Sneaker({ variant }: { variant: string }) {
  const gltf = useLoader(GLTFLoader, '/models/shoe.glb', (l) => l.setMeshoptDecoder(MeshoptDecoder))
  const [paints, setPaints] = useState<Record<string, THREE.Material>>()
  const spin = useRef<THREE.Group>(null)
  const shown = useRef<string | null>(null)

  const { shoe, mesh, scale } = useMemo(() => {
    const shoe = gltf.scene
    const box = new THREE.Box3().setFromObject(shoe)
    const c = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    shoe.position.set(shoe.position.x - c.x, shoe.position.y - box.min.y, shoe.position.z - c.z)
    let mesh: THREE.Mesh | undefined
    shoe.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      mesh = o
      o.castShadow = o.receiveShadow = true
    })
    return { shoe, mesh: mesh!, scale: 2.35 / size.x }
  }, [gltf])

  useEffect(() => {
    const names: string[] = gltf.parser.json.extensions.KHR_materials_variants.variants.map((v: { name: string }) => v.name)
    const mappings: { material: number; variants: number[] }[] = mesh.userData.gltfExtensions.KHR_materials_variants.mappings
    let live = true
    Promise.all(
      names.map(async (name, i) => {
        const m = mappings.find((x) => x.variants.includes(i))!
        return [name, (await gltf.parser.getDependency('material', m.material)) as THREE.Material] as const
      }),
    ).then((list) => live && setPaints(Object.fromEntries(list)))
    return () => {
      live = false
    }
  }, [gltf, mesh])

  useFrame(() => {
    if (spin.current) spin.current.rotation.y = rig.yaw
    if (!paints || shown.current === variant) return
    // Change colour while the shoe is end-on, so the swap hides inside the spin.
    if (shown.current === null || Math.abs(Math.cos(rig.yaw)) < 0.3 || Math.abs(rig.yawSpeed) < 0.2) {
      mesh.material = paints[variant]
      shown.current = variant
    }
  })

  return (
    <group position={[0, TOP, 0]}>
      <group ref={spin}>
        <primitive object={shoe} scale={1} />
      </group>
      <Plinth />
      <ScaleShoe shoe={shoe} scale={scale} />
    </group>
  )
}

/** The model is shared and cached, so its size is set once here and not multiplied on remount. */
function ScaleShoe({ shoe, scale }: { shoe: THREE.Object3D; scale: number }) {
  useEffect(() => {
    if (shoe.userData.sized) return
    shoe.userData.sized = true
    shoe.scale.multiplyScalar(scale)
    shoe.position.multiplyScalar(scale)
  }, [shoe, scale])
  return null
}

function Plinth() {
  return (
    <mesh position={[0, -1.02, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[1.42, 1.42, 2, 96]} />
      <meshStandardMaterial color="#0f1e24" roughness={0.34} metalness={0.1} envMapIntensity={2.2} />
    </mesh>
  )
}
