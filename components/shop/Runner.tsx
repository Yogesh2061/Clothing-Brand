'use client'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { hrefOf, sneakers } from '@/data/catalog'
import { money } from '@/data/brand'

const swatch: Record<string, string> = { midnight: '#1b86c4', beach: '#d9b1b1', street: '#242424' }

/** One sneaker, huge, in front of its own name. Picking a colour drives the shoe across. */
export function Runner() {
  const [at, setAt] = useState(0)
  const still = useReducedMotion()
  const shoe = sneakers[at]
  return (
    <section className="runner" id="sneakers">
      <div className="runner-plaster" aria-hidden />
      <h2 className="runner-name">
        <span>Bar</span> <span>Runner</span>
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
        <p>One-piece knit on a thick foam sole, in three colours.</p>
        <fieldset className="swatches">
          <legend>{shoe.short}</legend>
          {sneakers.map((p, i) => (
            <label key={p.id}>
              <input type="radio" name="runner" checked={i === at} onChange={() => setAt(i)} aria-label={p.short} />
              <span style={{ background: swatch[p.variant!] }} />
            </label>
          ))}
        </fieldset>
        <Link className="solid" href={hrefOf(shoe)}>View {shoe.short}, {money(shoe.price)}</Link>
      </div>
    </section>
  )
}
