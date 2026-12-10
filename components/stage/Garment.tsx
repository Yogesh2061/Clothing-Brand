'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildShell, type Sheet } from '@/lib/garmentShell'
import type { Art, Product } from '@/data/catalog'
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

// Built once per piece and kept: small, and slow enough to build to be felt.
const shells = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry]>()

/** The turning piece itself: a front and a back photo padded into one shape. */
export function Cloth({ art }: { art: Art }) {
  const urls = useMemo(() => [art.front, art.frontNormal, art.back, art.backNormal], [art])
  // Decoded away from the page's own work, so loading a piece does not stall the one on show.
  const pictures = useLoader(THREE.ImageBitmapLoader, urls, (l) => l.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
  const shape = useLoader(THREE.ImageLoader, art.shape)
  const gl = useThree((s) => s.gl)
  const [loaded, setLoaded] = useState(false)

  const [front, back] = useMemo(() => {
    let made = shells.get(art.shape)
    if (!made) {
      const shell = buildShell(pixels(shape))
      made = [toGeometry(shell.front), toGeometry(shell.back)]
      shells.set(art.shape, made)
    }
    return made
  }, [art, shape])

  const textures = useMemo(() => {
    const list = pictures.map((p, i) => {
      const t = new THREE.Texture(p as unknown as HTMLImageElement)
      t.flipY = false
      t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
      if (i % 2 === 0) t.colorSpace = THREE.SRGBColorSpace
      if (i > 1) {
        t.repeat.x = -1
        t.offset.x = 1
      }
      t.needsUpdate = true
      return t
    })
    return list
  }, [pictures, gl])

  // One picture per frame goes to the graphics card; all four at once would be a visible hitch.
  useEffect(() => {
    let k = 0
    let raf = requestAnimationFrame(function next() {
      if (k < textures.length) {
        gl.initTexture(textures[k++])
        raf = requestAnimationFrame(next)
        return
      }
      setLoaded(true)
      rig.reshade = true
      rig.wake()
    })
    return () => {
      cancelAnimationFrame(raf)
      for (const t of textures) t.dispose()
    }
  }, [textures, gl])

  const [f, fn, b, bn] = textures
  // The photos arrive already lit, so the cloth takes less of the lamp and leans cool against its warmth.
  const cloth = { color: '#b6bcc6', normalScale: bump, roughness: 0.94, metalness: 0, alphaTest: 0.5, alphaToCoverage: true, side: THREE.FrontSide, shadowSide: THREE.DoubleSide } as const
  return (
    <group visible={loaded}>
      <mesh geometry={front} castShadow receiveShadow>
        <meshStandardMaterial map={f} normalMap={fn} {...cloth} />
      </mesh>
      <mesh geometry={back} castShadow receiveShadow>
        <meshStandardMaterial map={b} normalMap={bn} {...cloth} />
      </mesh>
    </group>
  )
}

export function Garment({ product, index, count }: { product: Product; index: number; count: number }) {
  const group = useRef<THREE.Group>(null)
  useFrame(({ invalidate }, dt) => {
    const g = group.current
    if (!g) return
    const x = (wrap(index - rig.offset + count / 2, count) - count / 2) * SPACING
    g.visible = Math.abs(x) < SPACING * 1.5
    g.position.x = x
    if (wrap(rig.slot, count) === index) g.rotation.y = rig.yaw
    else {
      // A piece leaving the light turns back to face the room.
      const face = Math.round(g.rotation.y / (Math.PI * 2)) * Math.PI * 2
      const left = face - g.rotation.y
      g.rotation.y += left * (1 - Math.exp(-3.5 * Math.min(dt, 1 / 30)))
      if (Math.abs(left) > 0.01) invalidate()
    }
  })
  return (
    <group ref={group} position={[0, RAIL_Y, 0]}>
      <Cloth art={product.art!} />
      <Hanger clips={product.clips} />
    </group>
  )
}
