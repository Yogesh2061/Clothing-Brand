'use client'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Product } from '@/data/catalog'
import { money } from '@/data/brand'
import { useBag } from '@/lib/bag'
import { useStage } from '@/lib/stage'
import { SizeDiscs } from './SizeDiscs'

/** On a touch screen, a sideways swipe over the words moves to the next piece. The picture above keeps its own drag. */
export function BuyPanel({ product, onSwipe }: { product: Product; onSwipe?: (by: 1 | -1) => void }) {
  const size = useStage((s) => s.sizes[product.id])
  const pickSize = useStage((s) => s.pickSize)
  const add = useBag((s) => s.add)
  const still = useReducedMotion()
  const [missing, setMissing] = useState<string>()

  const button = useRef<HTMLButtonElement>(null)
  const picker = useRef<HTMLSelectElement>(null)
  const from = useRef<{ x: number; y: number } | null>(null)
  // Null until the page has been measured.
  const [far, setFar] = useState<boolean | null>(null)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setFar(!e.isIntersecting), { threshold: 0.6 })
    io.observe(button.current!)
    return () => io.disconnect()
  }, [])

  const swipeStart = (e: React.TouchEvent) => {
    from.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
  }
  const swipeEnd = (e: React.TouchEvent) => {
    if (!from.current || !onSwipe) return
    const dx = e.changedTouches[0].clientX - from.current.x
    const dy = e.changedTouches[0].clientY - from.current.y
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) onSwipe(dx < 0 ? 1 : -1)
  }

  const buy = (e: React.MouseEvent) => {
    if (!size) {
      setMissing(product.id)
      if (e.currentTarget.closest('.buybar')) picker.current?.focus()
      return
    }
    add(product.id, size)
    useBag.getState().setOpen(true)
  }

  return (
    <div className="panel" onTouchStart={swipeStart} onTouchEnd={swipeEnd}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={product.id}
          className="panel-words"
          initial={still ? { opacity: 0 } : { opacity: 0, y: 34 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.55, delay: still ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] } }}
          exit={still ? { opacity: 0 } : { opacity: 0, y: -22, transition: { duration: 0.2 } }}
        >
          <h1>{product.name}</h1>
          <p className="panel-line">{product.line}</p>
        </motion.div>
      </AnimatePresence>

      <SizeDiscs
        sizes={product.sizes}
        value={size}
        missing={missing === product.id && !size}
        onPick={(s) => pickSize(product.id, s)}
      />

      <button ref={button} className="buy" onClick={buy}>
        <span>Add to bag</span>
        <span className="buy-price">{money(product.price)}</span>
      </button>

      <dl className="facts">
        {product.details.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      {/* On a phone: keeps buying in reach while the button above is off the screen. */}
      {far !== null && createPortal(
        <div className="buybar" data-on={far || undefined}>
          <label data-missing={(missing === product.id && !size) || undefined}>
            <span className="sr-only">Size</span>
            <select ref={picker} value={size ?? ''} onChange={(e) => pickSize(product.id, e.target.value)}>
              <option value="" disabled>Size</option>
              {product.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <button className="buy" onClick={buy}>
            <span>Add to bag</span>
            <span className="buy-price">{money(product.price)}</span>
          </button>
        </div>,
        document.body,
      )}
    </div>
  )
}
