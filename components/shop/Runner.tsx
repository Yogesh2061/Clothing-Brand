'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { hrefOf } from '@/data/catalog'
import { money } from '@/data/brand'
import { useProducts } from './Shop'

/** One sneaker, huge, in front of its own name. Picking another drives it across. */
export function Runner() {
  const { sneakers } = useProducts()
  const [at, setAt] = useState(0)
  const still = useReducedMotion()
  const shoe = sneakers[at] ?? sneakers[0]
  if (!shoe) return null
  // "Bar Runner Cobalt", called Cobalt for short, is written across the wall as BAR RUNNER.
  const ending = ` ${shoe.short}`.toLowerCase()
  const words = (shoe.name.toLowerCase().endsWith(ending) ? shoe.name.slice(0, -ending.length) : shoe.name).split(/\s+/)
  const mid = Math.ceil(words.length / 2)
  const [left, right] = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')]
  return (
    <section className="runner" id="sneakers">
      <div className="runner-plaster" aria-hidden />
      <h2 className="runner-name" style={{ '--fit': Math.min(1, 9.5 / (left.length + right.length)) } as React.CSSProperties}>
        <span>{left}</span> {right && <span>{right}</span>}
      </h2>
      <div className="runner-floor">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img
            key={shoe.id}
            src={shoe.front}
            width={1200}
            height={860}
            alt={shoe.name}
            initial={still ? { opacity: 0 } : { opacity: 0, x: '-40%', rotate: -3 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={still ? { opacity: 0 } : { opacity: 0, x: '40%', transition: { duration: 0.28, ease: [0.5, 0, 0.9, 0.4] } }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </AnimatePresence>
      </div>
      <div className="runner-foot">
        <p>{shoe.line}</p>
        {sneakers.length > 1 && <fieldset className="swatches">
          <legend>{shoe.short}</legend>
          {sneakers.map((p, i) => (
            <label key={p.id}>
              <input type="radio" name="runner" checked={p === shoe} onChange={() => setAt(i)} aria-label={p.name} />
              <span><Image src={p.front} alt="" width={100} height={72} /></span>
            </label>
          ))}
        </fieldset>}
        <Link className="solid" href={hrefOf(shoe)}>View {shoe.short}, {money(shoe.price)}</Link>
      </div>
    </section>
  )
}
