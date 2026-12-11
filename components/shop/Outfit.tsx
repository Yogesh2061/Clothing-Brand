'use client'
import { useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { hrefOf } from '@/data/catalog'
import { money } from '@/data/brand'
import { useBag } from '@/lib/bag'
import { outfitParts } from '@/lib/sections'
import { wrap } from '@/lib/stage'
import { useProducts } from './Shop'

type Part = ReturnType<typeof outfitParts>[number]

/** Dress one figure: pick a top, trousers and sneakers, choose sizes, and buy the lot. */
export function Outfit() {
  const { products } = useProducts()
  const parts = useMemo(() => outfitParts(products), [products])
  // One kind of thing is not an outfit.
  return parts.length > 1 ? <Dresser key={parts.map((p) => p.key + p.list.length).join()} parts={parts} /> : null
}

function Dresser({ parts }: { parts: Part[] }) {
  const [at, setAt] = useState(parts.map(() => 0))
  const [way, setWay] = useState(1)
  // Kept per part, so a size stays chosen while you try other pieces.
  const [sizes, setSizes] = useState<(string | undefined)[]>(parts.map(() => undefined))
  const [asked, setAsked] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()

  const picked = parts.map((p, i) => p.list[at[i]])
  const sizeOf = (i: number) => (picked[i].sizes.includes(sizes[i] ?? '') ? sizes[i] : undefined)
  const total = picked.reduce((n, p) => n + p.price, 0)
  const missing = parts.findIndex((_, i) => !sizeOf(i))

  const show = (i: number, to: number, by: number) => {
    setWay(by)
    setAt((now) => now.map((v, k) => (k === i ? to : v)))
  }
  const step = (i: number, by: number) => show(i, wrap(at[i] + by, parts[i].list.length), by)

  const addAll = () => {
    if (missing >= 0) {
      setAsked(true)
      box.current?.querySelector<HTMLInputElement>(`[name="size-${parts[missing].key}"]`)?.focus()
      return
    }
    const bag = useBag.getState()
    picked.forEach((p, i) => bag.add(p.id, sizeOf(i)!))
    bag.setOpen(true)
  }

  return (
    <section className="outfit" id="outfit">
      <h2>Build an outfit</h2>

      <div className="figure">
        {parts.map((part, i) => (
          <div key={part.key} className="figure-part" data-part={part.key}>
            <AnimatePresence initial={false} custom={way}>
              <motion.span
                key={picked[i].id}
                className="worn"
                custom={way}
                variants={{
                  off: (w: number) => (still ? { opacity: 0 } : { opacity: 0, x: w * 150, rotate: w * 7 }),
                  on: { opacity: 1, x: 0, rotate: 0 },
                  gone: (w: number) => (still ? { opacity: 0 } : { opacity: 0, x: w * -150, rotate: w * -7, transition: { duration: 0.22 } }),
                }}
                initial="off"
                animate="on"
                exit="gone"
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              >
                {part.key === 'shoe' && <img src={picked[i].front} alt="" width={1200} height={860} draggable={false} />}
                <img src={picked[i].front} alt={picked[i].name} width={1200} height={part.key === 'shoe' ? 860 : 1440} draggable={false} />
              </motion.span>
            </AnimatePresence>
            {part.list.length > 1 && <>
            <button className="flick" data-dir="back" onClick={() => step(i, -1)} aria-label={`Previous ${part.word}`}><Arrow back /></button>
            <button className="flick" onClick={() => step(i, 1)} aria-label={`Next ${part.word}`}><Arrow /></button>
            </>}
          </div>
        ))}
      </div>

      <div className="outfit-buy" ref={box}>
        {parts.map((part, i) => (
          <div key={part.key} className="slot">
            <p className="slot-now">
              <Link href={hrefOf(picked[i])}>{picked[i].name}</Link>
              <span>{money(picked[i].price)}</span>
            </p>
            <div className="slot-pick">
              <fieldset className="thumbs" data-part={part.key}>
                <legend className="sr-only">{part.name}</legend>
                {part.list.map((p, k) => (
                  <label key={p.id}>
                    <input type="radio" name={`outfit-${part.key}`} checked={k === at[i]} onChange={() => show(i, k, k > at[i] ? 1 : -1)} aria-label={p.name} />
                    <span><Image src={p.front} alt="" width={100} height={part.key === 'shoe' ? 72 : 120} /></span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="chips" data-missing={(asked && !sizeOf(i)) || undefined}>
                <legend className="sr-only">{`Size, ${picked[i].name}`}</legend>
                {picked[i].sizes.map((s) => (
                  <label key={s}>
                    <input type="radio" name={`size-${part.key}`} checked={sizeOf(i) === s} onChange={() => setSizes((now) => now.map((v, k) => (k === i ? s : v)))} />
                    <span>{s}</span>
                  </label>
                ))}
              </fieldset>
            </div>
          </div>
        ))}
        <button className="buy" onClick={addAll}>
          <span>Add outfit to bag</span>
          <span className="buy-price">{money(total)}</span>
        </button>
        <p className="outfit-note" role="status">{asked && missing >= 0 && 'Choose a size for each piece.'}</p>
      </div>
    </section>
  )
}

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={back ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M4 11h14M12 5l6 6-6 6" />
    </svg>
  )
}
