'use client'
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { products, type Kind } from '@/data/catalog'
import { ProductTile } from './Piece'

const tabs: [label: string, kind: Kind | 'all'][] = [['All', 'all'], ['Clothing', 'clothing'], ['Sneakers', 'sneakers']]

export function Catalogue() {
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const list = products.filter((p) => kind === 'all' || p.kind === kind)
  return (
    <section className="all" id="products">
      <div className="all-head">
        <h2>Products</h2>
        <div className="tabs" role="group" aria-label="Show">
          {tabs.map(([label, k]) => (
            <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
              {kind === k && <motion.span className="tabs-mark" layoutId="tabs-mark" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
      <ul className="grid-all" data-kind={kind}>
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((p) => (
            <motion.li
              key={p.id}
              layout="position"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            >
              <ProductTile product={p} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}
