'use client'
import { useEffect, useMemo, useState } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { Art } from '@/data/catalog'
import { BOARD } from '@/lib/garmentShell'
import { Cloth } from './Garment'
import { rig } from './rig'

/** How high the record sits, which is where soles rest. */
export const TOP = -0.78

export function Sneaker({ variant }: { variant: string }) {
  const gltf = useLoader(GLTFLoader, '/models/shoe.glb', (l) => l.setMeshoptDecoder(MeshoptDecoder))
  const [paints, setPaints] = useState<Record<string, THREE.Material>>()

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
    ).then((list) => {
      if (!live) return
      setPaints(Object.fromEntries(list))
      rig.wake()
    })
    return () => {
      live = false
    }
  }, [gltf, mesh])

  useEffect(() => {
    if (!paints) return
    mesh.material = paints[variant]
    rig.reshade = true
    rig.wake()
  }, [mesh, paints, variant])

  return (
    <group position={[0, TOP, 0]} visible={!!paints}>
      <primitive object={shoe} />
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

/** Sneakers made from two photos. Their soles sit at 900 on the board. */
const SOLE = 900
/** A flat photo seen from above looks like it hovers, so it is pressed into the record a little. */
const PRESS = 0.09
export function PhotoShoe({ art }: { art: Art }) {
  return (
    <group position={[0, TOP + BOARD.drop + (SOLE - BOARD.top) / BOARD.unit - PRESS, 0]}>
      <Cloth art={art} />
    </group>
  )
}
