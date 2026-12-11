'use client'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { hrefOf, type Kind, type Product } from '@/data/catalog'
import { tone, useTints } from '@/lib/tint'
import { MAX_ZOOM, useStage, wrap } from '@/lib/stage'
import { zoomBy, zoomTo } from './zoom'
import { BuyPanel } from '@/components/shop/BuyPanel'
import { useProducts } from '@/components/shop/Shop'

// Two separate downloads, so neither section waits for the other's 3D.
const RailCanvas = dynamic(() => import('./RailCanvas'), { ssr: false })
const DeckCanvas = dynamic(() => import('./DeckCanvas'), { ssr: false })
const none: Product[] = []

/** If the browser cannot draw 3D, the still picture stays and the shop keeps working. */
class StillInstead extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M4 10h12M11 5l5 5-5 5" />
  </svg>
)

const Sign = ({ plus }: { plus?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d={plus ? 'M3 9h12M9 3v12' : 'M3 9h12'} />
  </svg>
)

/** Lives in a section's layout, so the 3D room stays put while you move between its products. Only that section's products are in it. */
export function ProductStage({ kind }: { kind: Kind }) {
  const { slug } = useParams<{ slug?: string }>()
  const products = useProducts()[kind]
  const product = slug ? products.find((p) => p.id === slug) : products[0]
  const deck = kind === 'sneakers'
  const tintOf = useTints(deck ? products : none)
  const router = useRouter()
  const turn = useStage((s) => s.turn)
  const zoom = useStage((s) => s.zoom)
  const handled = useStage((s) => s.handled)
  const playing = useStage((s) => s.playing)
  const [lit, setLit] = useState(false)
  const [go, setGo] = useState(false)
  const crate = useRef<HTMLElement>(null)
  const onReady = useCallback(() => setLit(true), [])

  const at = product ? products.indexOf(product) : 0
  const prev = products[wrap(at - 1, products.length)]
  const next = products[wrap(at + 1, products.length)]

  useEffect(() => {
    if (!next) return
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, select, textarea, dialog') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'ArrowRight') router.push(hrefOf(next), { scroll: false })
      if (e.key === 'ArrowLeft') router.push(hrefOf(prev), { scroll: false })
      if (e.key === '+' || e.key === '=') zoomBy(1.5)
      if (e.key === '-') zoomBy(1 / 1.5)
      if (e.key === '0') zoomTo(1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [router, next, prev])

  useEffect(() => () => useStage.setState({ playing: false }), [])

  // The page comes first. The 3D waits until the browser has a moment to spare.
  useEffect(() => {
    // Safari has no idle callback.
    if (!('requestIdleCallback' in window)) {
      const t = setTimeout(() => setGo(true), 250)
      return () => clearTimeout(t)
    }
    const t = requestIdleCallback(() => setGo(true), { timeout: 1500 })
    return () => cancelIdleCallback(t)
  }, [])

  // Keeps the chosen pair in sight when the crate is wider than the screen.
  const id = product?.id
  useEffect(() => {
    const box = crate.current
    const now = box?.querySelector<HTMLElement>('[aria-current]')
    if (box && now) box.scrollTo({ left: now.offsetLeft - (box.clientWidth - now.offsetWidth) / 2, behavior: 'smooth' })
  }, [id])

  if (!product) return null
  return (
    <section className="stage" data-kind={kind} data-ready={lit}>
      {/* Shown until the 3D room is ready, and kept if it never is. */}
      <img className="stage-still" src={product.front} alt={product.name} data-kind={product.kind} />
      <StillInstead>
        {go && (deck ? <DeckCanvas product={product} tintOf={tintOf} onReady={onReady} /> : <RailCanvas product={product} onReady={onReady} />)}
      </StillInstead>
      <div className="stage-shade" aria-hidden />
      <BuyPanel product={product} onSwipe={products.length > 1 ? (by) => router.push(hrefOf(by > 0 ? next : prev), { scroll: false }) : undefined} />
      <p className="hint" data-gone={handled || undefined}>
        <span className="hint-mouse">Drag to {deck ? 'spin the record' : 'turn'}, scroll up to zoom</span>
        <span className="hint-touch">Drag to {deck ? 'spin' : 'turn'}, pinch to zoom</span>
      </p>
      <div className="picker">
        {deck && products.length > 1 && (
          <nav className="crate" ref={crate} aria-label="Sneakers">
            {products.map((p) => (
              <Link key={p.id} href={hrefOf(p)} scroll={false} aria-label={p.name} aria-current={p === product ? 'page' : undefined} style={{ '--c': tone(tintOf(p.id), 0.36), '--d': tone(tintOf(p.id), 0.2) } as React.CSSProperties}>
                <span className="crate-disc" />
                <span className="crate-sleeve"><Image src={p.front} alt="" width={120} height={86} /></span>
              </Link>
            ))}
          </nav>
        )}
        {!deck && products.length > 1 && <>
        <Link className="icon" data-dir="back" href={hrefOf(prev)} scroll={false} aria-label={`Previous: ${prev.name}`}><Arrow flip /></Link>
        <Link className="icon" href={hrefOf(next)} scroll={false} aria-label={`Next: ${next.name}`}><Arrow /></Link>
        <Link className="picker-next" href={hrefOf(next)} scroll={false} tabIndex={-1} aria-hidden>Next: {next.short}</Link>
        </>}
        <div className="zoom" role="group" aria-label="Zoom">
          <button onClick={() => zoomBy(1 / 1.5)} disabled={zoom <= 1} aria-label="Zoom out"><Sign /></button>
          <button onClick={() => zoomBy(1.5)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in"><Sign plus /></button>
        </div>
        {deck ? (
          <button className="turn" onClick={() => useStage.setState({ playing: !playing, handled: true })}>{playing ? 'Stop' : 'Spin'}</button>
        ) : (
          <button className="turn" onClick={turn}>Turn it round</button>
        )}
      </div>
    </section>
  )
}
