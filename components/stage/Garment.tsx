'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildShell, type Sheet } from '@/lib/garmentShell'
import { clothing, type Product } from '@/data/catalog'
import { wrap } from '@/lib/stage'
import { Hanger } from './Rail'
import { RAIL_Y, SPACING, rig } from './rig'

const bump = new THREE.Vector2(0.75, 0.75)

function pixels(img: HTMLImageElement) {
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0)
  return g.getImageData(0, 0, c.width, c.height)
}

function toGeometry(s: Sheet) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(s.position, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2))
  g.setIndex(new THREE.BufferAttribute(s.index, 1))
  g.computeVertexNormals()
  // Ease the normals towards the viewer, so the rolled edges shade softly instead of going black.
  const n = g.attributes.normal as THREE.BufferAttribute
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i) * 0.45
    const y = n.getY(i) * 0.45
    const z = n.getZ(i)
    const l = Math.hypot(x, y, z) || 1
    n.setXYZ(i, x / l, y / l, z / l)
  }
  return g
}

export function Garment({ product, index }: { product: Product; index: number }) {
  const base = `/garments/${product.id}`
  const textures = useLoader(THREE.TextureLoader, [product.front, `${base}-front-n.webp`, product.back, `${base}-back-n.webp`])
  const shape = useLoader(THREE.ImageLoader, `${base}-shape.png`)
  const anisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())

  const [front, back] = useMemo(() => {
    const [f, , b, bn] = textures
    f.colorSpace = b.colorSpace = THREE.SRGBColorSpace
    for (const t of textures) t.anisotropy = anisotropy
    for (const t of [b, bn]) {
      t.repeat.x = -1
      t.offset.x = 1
    }
    const shell = buildShell(pixels(shape))
    return [toGeometry(shell.front), toGeometry(shell.back)]
  }, [textures, shape, anisotropy])

  useEffect(() => () => {
    front.dispose()
    back.dispose()
  }, [front, back])

  const group = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const n = clothing.length
    const x = (wrap(index - rig.offset + n / 2, n) - n / 2) * SPACING
    g.visible = Math.abs(x) < SPACING * 1.5
    g.position.x = x
    if (wrap(rig.slot, n) === index) g.rotation.y = rig.yaw
    else {
      // A piece leaving the light turns back to face the room.
      const face = Math.round(g.rotation.y / (Math.PI * 2)) * Math.PI * 2
      g.rotation.y += (face - g.rotation.y) * (1 - Math.exp(-3.5 * dt))
    }
  })

  const [f, fn, b, bn] = textures
  // The photos arrive already lit, so the cloth takes less of the lamp and leans cool against its warmth.
  const cloth = { color: '#b6bcc6', normalScale: bump, roughness: 0.94, metalness: 0, alphaTest: 0.5, alphaToCoverage: true, side: THREE.FrontSide, shadowSide: THREE.DoubleSide } as const
  return (
    <group ref={group} position={[0, RAIL_Y, 0]}>
      <mesh geometry={front} castShadow receiveShadow>
        <meshStandardMaterial map={f} normalMap={fn} {...cloth} />
      </mesh>
      <mesh geometry={back} castShadow receiveShadow>
        <meshStandardMaterial map={b} normalMap={bn} {...cloth} />
      </mesh>
      <Hanger clips={product.clips} />
    </group>
  )
}
