'use client'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Product } from '@/data/catalog'
import { money } from '@/data/brand'
import { useBag } from '@/lib/bag'
import { useStage } from '@/lib/stage'
import { SizeDiscs } from './SizeDiscs'

export function BuyPanel({ product }: { product: Product }) {
  const size = useStage((s) => s.sizes[product.id])
  const pickSize = useStage((s) => s.pickSize)
  const add = useBag((s) => s.add)
  const still = useReducedMotion()
  const [missing, setMissing] = useState<string>()

  const buy = () => {
    if (!size) return setMissing(product.id)
    add(product.id, size)
    useBag.getState().setOpen(true)
  }

  return (
    <div className="panel">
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

      <button className="buy" onClick={buy}>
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
    </div>
  )
}
