'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { RAIL_Y } from './rig'

const steel = { color: '#b9b2aa', metalness: 1, roughness: 0.28, envMapIntensity: 5 } as const

export function Rail() {
  return (
    <group position={[0, RAIL_Y, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 24, 20]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {[-5.4, -1.8, 1.8, 5.4].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 2.4, 12]} />
            <meshStandardMaterial {...steel} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.048, 0.048, 0.12, 20]} />
            <meshStandardMaterial {...steel} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Hanger drawn in its own space: the origin is the point that rides on the rail. Trouser clips are in the photos. */
export function Hanger({ clips }: { clips?: boolean }) {
  const { wire, bar } = useMemo(() => {
    const v = (x: number, y: number) => new THREE.Vector3(x, y, 0)
    const pts: THREE.Vector3[] = []
    for (let a = -0.15; a <= Math.PI * 1.15; a += 0.2) pts.push(v(Math.cos(Math.PI - a) * 0.062, Math.sin(Math.PI - a) * 0.062))
    pts.push(v(0.052, -0.06), v(0.004, -0.13), v(0, -0.2), v(0, clips ? -0.385 : -0.48))
    const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.0115, 10)
    const arms = clips
      ? [v(-0.36, -0.385), v(0.36, -0.385)]
      : [v(-0.4, -0.67), v(-0.2, -0.56), v(0, -0.48), v(0.2, -0.56), v(0.4, -0.67)]
    const bar = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arms), 24, 0.0115, 10)
    return { wire, bar }
  }, [clips])

  return (
    <>
      <mesh geometry={wire} castShadow>
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh geometry={bar} castShadow>
        <meshStandardMaterial {...steel} />
      </mesh>
    </>
  )
}
