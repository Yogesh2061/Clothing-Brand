'use client'
import { useEffect, useRef } from 'react'
import { makeWater, type Mirror } from '@/lib/water'

/** The wet floor of the opening screen. The plain reflection beside it stays if this cannot run. */
export function Water() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const hero = canvas.closest<HTMLElement>('.hero')!
    const floor = canvas.parentElement!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches

    const read = (): Mirror => {
      const f = floor.getBoundingClientRect()
      const fontOf = (e: Element) => {
        const c = getComputedStyle(e)
        return `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`
      }
      const letters = [...hero.querySelectorAll(':scope > .sign span')].map((e) => ({ e, r: e.getBoundingClientRect() }))
      const foot = Math.max(...letters.map((l) => l.r.bottom))
      const lines = [...hero.querySelectorAll('.tagline > span > span')].map((e) => ({ e, r: e.getBoundingClientRect(), px: parseFloat(getComputedStyle(e).fontSize) }))
      const last = lines[lines.length - 1]
      // Baselines measured down from the waterline each word stands on.
      const low = last.r.bottom - last.px * 0.12
      const tagTop = low - f.top
      return {
        sign: letters.map(({ e, r }) => ({ text: e.textContent!, x: r.left - f.left, base: foot - r.bottom, font: fontOf(e) })),
        tag: lines.map(({ e, r, px }) => ({ text: e.textContent!, x: r.left - f.left, base: tagTop + px * 0.14 + (last.r.bottom - r.bottom), font: fontOf(e) })),
        tagTop,
      }
    }

    const water = makeWater(canvas, read, still)
    if (!water) return
    let live = true
    let seen = false
    let was = { x: 0, y: 0 }
    const io = new IntersectionObserver(([e]) => water.run((seen = e.isIntersecting)))
    const ro = new ResizeObserver(() => water.fit())
    document.fonts.ready.then(() => {
      if (!live) return
      water.fit()
      hero.dataset.water = 'on'
      ro.observe(canvas)
      io.observe(canvas)
    })
    const splash = (e: PointerEvent, strength: number) => {
      const r = floor.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      if (y > 0 && seen) water.drop(x, y, strength)
    }
    const move = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - was.x, e.clientY - was.y) < 60) return
      was = { x: e.clientX, y: e.clientY }
      splash(e, 0.8)
    }
    const down = (e: PointerEvent) => splash(e, 1.7)
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerdown', down)
    return () => {
      live = false
      delete hero.dataset.water
      io.disconnect()
      ro.disconnect()
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerdown', down)
      water.end()
    }
  }, [])

  return <canvas ref={ref} className="hero-water" />
}
