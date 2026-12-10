'use client'
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { clothing, type Product } from '@/data/catalog'
import { useStage, wrap } from '@/lib/stage'
import { rig } from './rig'
import { panTo, zoomBy, zoomTo } from './zoom'

const stacked = '(max-width: 820px), (max-aspect-ratio: 19/20)'
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Frames the piece for the screen: right of the panel on desktop, above it on a phone. */
export function Camera({ kind }: { kind: Product['kind'] }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)

  useEffect(() => {
    const aspect = size.width / size.height
    const tall = window.matchMedia(stacked).matches
    const t = Math.tan((15 * Math.PI) / 180)
    const z = tall ? Math.max(7.2, (kind === 'sneakers' ? 3 : 2.7) / (2 * t * aspect)) : 7.25
    const h = 2 * t * z
    const x = tall ? 0 : -Math.min(h * aspect * 0.1, 0.95)
    camera.fov = 30
    camera.aspect = aspect
    if (kind === 'sneakers') {
      camera.position.set(x, 1.05, z)
      camera.rotation.set(-0.15, 0, 0)
    } else {
      camera.position.set(x, tall ? 2.35 - h / 2 : 0.06, z)
      camera.rotation.set(0, 0, 0)
    }
    camera.zoom = 1
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const mid = new THREE.Vector3(0, kind === 'sneakers' ? -0.3 : 0.1, 0).project(camera)
    const [w, tallness] = kind === 'sneakers' ? [1.2, 0.6] : [1.2, 1.45]
    rig.frame = { x: mid.x, y: mid.y, w: (2 * w) / (h * aspect), h: (2 * tallness) / h }
    zoomTo(1)
  }, [camera, size, kind])

  // Zooms the lens instead of moving the camera, so close-ups do not distort or clip into the cloth.
  useFrame((_, dt) => {
    const k = calm() ? 1 : 1 - Math.exp(-12 * dt)
    rig.zoom += (rig.zoomGoal - rig.zoom) * k
    rig.panX += (rig.panGoalX - rig.panX) * k
    rig.panY += (rig.panGoalY - rig.panY) * k
    camera.zoom = rig.zoom
    camera.updateProjectionMatrix()
    const p = camera.projectionMatrix
    p.elements[8] = -(rig.frame.x * (1 - rig.zoom) + rig.panX)
    p.elements[9] = -(rig.frame.y * (1 - rig.zoom) + rig.panY)
    camera.projectionMatrixInverse.copy(p).invert()
  })
  return null
}

/** Moves the rail to the chosen piece and turns whatever is on show. */
export function Drive({ product }: { product: Product }) {
  const shown = useRef<string | null>(null)
  const turns = useRef(useStage.getState().turns)

  useEffect(() => {
    const first = shown.current === null
    if (shown.current === product.id) return
    shown.current = product.id
    if (product.kind === 'clothing') {
      const n = clothing.length
      let by = wrap(clothing.indexOf(product) - rig.slot, n)
      if (by > n / 2) by -= n
      rig.slot += by
      if (first || calm()) rig.offset = rig.slot
    }
    rig.yawSpeed = 0
    zoomTo(1)
    if (calm()) rig.yaw = rig.yawGoal = restOf(product)
    else if (product.kind === 'sneakers' && !first) {
      rig.yawGoal = restOf(product) + Math.PI * 2 * (Math.floor(rig.yaw / (Math.PI * 2)) + 1)
    } else {
      rig.yaw = restOf(product) - 1.5
      rig.yawGoal = restOf(product)
    }
  }, [product])

  useFrame((_, frame) => {
    const dt = Math.min(frame, 1 / 30)
    rig.speed += ((rig.slot - rig.offset) * 22 - rig.speed * 9) * dt
    rig.offset += rig.speed * dt

    const pressed = useStage.getState().turns
    if (pressed !== turns.current) {
      turns.current = pressed
      const from = rig.yawGoal ?? Math.round(rig.yaw / Math.PI) * Math.PI
      rig.yawGoal = from + Math.PI
      if (calm()) rig.yaw = rig.yawGoal
    }
    if (rig.dragging) return

    if (rig.yawGoal === null) {
      rig.yaw += rig.yawSpeed * dt
      rig.yawSpeed *= Math.exp(-2.1 * dt)
      // It stays where you leave it.
      return
    }
    rig.yawSpeed += ((rig.yawGoal - rig.yaw) * 13 - rig.yawSpeed * 6.6) * dt
    rig.yaw += rig.yawSpeed * dt
  }, -1)
  return null
}

const restOf = (p: Product) => (p.kind === 'sneakers' ? 0.5 : 0)

/**
 * Hands on the piece. Drag sideways to turn it. Zoom with the wheel, a pinch or a double click, then drag up and down to look around.
 * The page still scrolls: the wheel only zooms in from the top of the page, and only zooms out while zoomed in.
 */
export function Turn() {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    const el = gl.domElement
    const held = new Map<number, { x: number; y: number }>()
    let t = 0
    let v = 0
    let gap = 0
    let mid = { x: 0, y: 0 }

    const at = (x: number, y: number) => {
      const r = el.getBoundingClientRect()
      return { x: ((x - r.left) / r.width) * 2 - 1, y: 1 - ((y - r.top) / r.height) * 2 }
    }
    const moveView = (dx: number, dy: number) => {
      const beforeX = rig.panGoalX
      const beforeY = rig.panGoalY
      panTo(beforeX + (2 * dx) / el.clientWidth, beforeY - (2 * dy) / el.clientHeight)
      rig.panX += rig.panGoalX - beforeX
      rig.panY += rig.panGoalY - beforeY
    }
    const pinch = () => {
      const [a, b] = [...held.values()]
      gap = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
      mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
    const handled = () => {
      if (!useStage.getState().handled) useStage.setState({ handled: true })
    }

    const down = (e: PointerEvent) => {
      if (held.size > 1 || (e.pointerType === 'mouse' && e.button !== 0)) return
      held.set(e.pointerId, { x: e.clientX, y: e.clientY })
      t = e.timeStamp
      v = 0
      rig.dragging = true
      rig.yawGoal = null
      rig.yawSpeed = 0
      el.setPointerCapture(e.pointerId)
      el.style.cursor = 'grabbing'
      if (held.size === 2) pinch()
    }
    const move = (e: PointerEvent) => {
      const was = held.get(e.pointerId)
      if (!was) return
      const dx = e.clientX - was.x
      const dy = e.clientY - was.y
      held.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (dx || dy) handled()
      if (held.size === 2) {
        const oldGap = gap
        const oldMid = mid
        pinch()
        const p = at(mid.x, mid.y)
        zoomBy(gap / oldGap, p.x, p.y)
        moveView(mid.x - oldMid.x, mid.y - oldMid.y)
        return
      }
      // Close up, the same drag turns the piece less, so it keeps pace with the hand.
      const turned = (dx * 0.0095) / rig.zoom
      v = v * 0.5 + (turned / Math.max(1, e.timeStamp - t)) * 500
      t = e.timeStamp
      rig.yaw += turned
      if (rig.zoomGoal > 1) moveView(0, dy)
    }
    const up = (e: PointerEvent) => {
      if (!held.delete(e.pointerId)) return
      if (held.size) {
        // One finger of a pinch lifted: the other carries on without a jump.
        v = 0
        t = e.timeStamp
        return
      }
      rig.dragging = false
      rig.yawSpeed = calm() || e.timeStamp - t > 80 ? 0 : THREE.MathUtils.clamp(v, -14, 14)
      el.style.cursor = 'grab'
    }

    let lastWheel = 0
    let wheelZooms = false
    const wheel = (e: WheelEvent) => {
      const fresh = e.timeStamp - lastWheel > 220
      lastWheel = e.timeStamp
      const trackpadPinch = e.ctrlKey
      // One flick does one thing: scrolling up to the top must not run on into a zoom, nor zooming out into a scroll.
      if (fresh) wheelZooms = rig.zoomGoal > 1 || (e.deltaY < 0 && window.scrollY < 2)
      if (!trackpadPinch && !wheelZooms) return
      e.preventDefault()
      handled()
      const lines = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1
      const step = THREE.MathUtils.clamp(e.deltaY * lines, -120, 120)
      const p = at(e.clientX, e.clientY)
      zoomBy(Math.exp(-step * (trackpadPinch ? 0.01 : 0.0022)), p.x, p.y)
    }
    const double = (e: MouseEvent) => {
      handled()
      const p = at(e.clientX, e.clientY)
      zoomTo(rig.zoomGoal > 1 ? 1 : 2, p.x, p.y)
    }
    const touch = (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault()
    }
    // Zoomed out, an up or down swipe scrolls the page. Zoomed in, it looks around the piece.
    const setTouch = (zoom: number) => (el.style.touchAction = zoom > 1 ? 'none' : 'pan-y')
    setTouch(rig.zoomGoal)
    const unsubscribe = useStage.subscribe((s) => setTouch(s.zoom))

    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('dblclick', double)
    el.addEventListener('touchstart', touch, { passive: false })
    el.addEventListener('touchmove', touch, { passive: false })
    return () => {
      unsubscribe()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('dblclick', double)
      el.removeEventListener('touchstart', touch)
      el.removeEventListener('touchmove', touch)
      rig.dragging = false
    }
  }, [gl])
  return null
}
