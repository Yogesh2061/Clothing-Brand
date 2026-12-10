'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Component, useCallback, useEffect, useState } from 'react'
import { hrefOf, productById, products, type Kind } from '@/data/catalog'
import { MAX_ZOOM, useStage, wrap } from '@/lib/stage'
import { zoomBy, zoomTo } from './zoom'
import { BuyPanel } from '@/components/shop/BuyPanel'

const StageCanvas = dynamic(() => import('./StageCanvas'), { ssr: false })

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

/** Lives in the product layout, so the 3D room stays put while you move between products. */
export function ProductStage() {
  const id = usePathname().split('/').pop() ?? ''
  const product = productById(id)
  const router = useRouter()
  const turn = useStage((s) => s.turn)
  const zoom = useStage((s) => s.zoom)
  const handled = useStage((s) => s.handled)
  const [lit, setLit] = useState<Kind>()
  const kind = product?.kind
  const onReady = useCallback(() => kind && setLit(kind), [kind])

  const at = product ? products.indexOf(product) : 0
  const prev = products[wrap(at - 1, products.length)]
  const next = products[wrap(at + 1, products.length)]

  useEffect(() => {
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

  if (!product) return null
  return (
    <section className="stage" data-kind={product.kind} data-ready={lit === product.kind}>
      {/* Shown until the 3D room is ready, and kept if it never is. */}
      <img className="stage-still" src={product.front} alt={product.name} data-kind={product.kind} />
      <StillInstead>
        <StageCanvas product={product} onReady={onReady} />
      </StillInstead>
      <div className="stage-shade" aria-hidden />
      <BuyPanel product={product} />
      <p className="hint" data-gone={handled || undefined}>
        <span className="hint-mouse">Drag to turn, scroll up to zoom</span>
        <span className="hint-touch">Drag to turn, pinch to zoom</span>
      </p>
      <div className="picker">
        <Link className="icon" data-dir="back" href={hrefOf(prev)} scroll={false} aria-label={`Previous: ${prev.name}`}><Arrow flip /></Link>
        <Link className="icon" href={hrefOf(next)} scroll={false} aria-label={`Next: ${next.name}`}><Arrow /></Link>
        <Link className="picker-next" href={hrefOf(next)} scroll={false} tabIndex={-1} aria-hidden>Next: {next.short}</Link>
        <div className="zoom" role="group" aria-label="Zoom">
          <button onClick={() => zoomBy(1 / 1.5)} disabled={zoom <= 1} aria-label="Zoom out"><Sign /></button>
          <button onClick={() => zoomBy(1.5)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in"><Sign plus /></button>
        </div>
        <button className="turn" onClick={turn}>Turn it round</button>
      </div>
    </section>
  )
}
