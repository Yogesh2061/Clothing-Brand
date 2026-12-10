'use client'
import { useEffect, useRef } from 'react'
import { brand } from '@/data/brand'
import { Water } from './Water'

// Two lines on a phone, one everywhere else.
const [first, ...rest] = brand.tagline.split(' ')

/** The shop front after closing: the sign lit, standing on a wet floor. The lamp on the wall follows the pointer. */
export function Hero() {
  const room = useRef<HTMLElement>(null)
  const lamp = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = room.current
    const light = lamp.current
    if (!el || !light) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let goal: { x: number; y: number } | null = null
    const at = { x: el.clientWidth * 0.62, y: el.clientHeight * 0.3 }
    let raf = 0
    let visible = true

    const draw = (t: number) => {
      raf = 0
      const w = el.clientWidth
      const h = el.clientHeight
      // Nobody pointing: the lamp swings slowly along the wall on its own.
      const to = goal ?? (still ? at : { x: w * (0.5 + Math.sin(t / 3400) * 0.34), y: h * 0.3 })
      at.x += (to.x - at.x) * (goal ? 0.12 : 0.03)
      at.y += (to.y - at.y) * (goal ? 0.12 : 0.03)
      light.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) translate(-50%, -50%)`
      if (visible && (!still || goal)) raf = requestAnimationFrame(draw)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(draw)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const b = el.getBoundingClientRect()
      goal = { x: e.clientX - b.left, y: e.clientY - b.top }
      wake()
    }
    const leave = () => {
      goal = null
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) wake()
    })
    io.observe(el)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <section className="hero" ref={room}>
      <div className="hero-wall" aria-hidden>
        <div className="hero-lamp" ref={lamp} />
      </div>
      <Sign />
      <div className="hero-floor" aria-hidden>
        <div className="hero-wet"><Sign /></div>
        <Water />
      </div>
      {/* Bends the reflection the way a thin film of water does. */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="wet" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.075" numOctaves="3" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="34" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <h1 className="tagline">
        <span className="sr-only">{brand.name}. {brand.tagline}</span>
        <span className="tagline-tube" aria-hidden><span>{first}</span> <span>{rest.join(' ')}</span></span>
      </h1>
    </section>
  )
}

function Sign() {
  return (
    <p className="sign" aria-hidden>
      {[...brand.name].map((c, i) => (
        <span key={i} data-c={c} style={{ '--i': i } as React.CSSProperties}>{c}</span>
      ))}
    </p>
  )
}
