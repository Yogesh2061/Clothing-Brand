'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { hrefOf } from '@/data/catalog'
import { money } from '@/data/brand'
import { MAX_QTY, totalOf, useBag } from '@/lib/bag'
import { useProducts } from './Shop'

export function BagDrawer() {
  const { byId } = useProducts()
  const { lines, open, setOpen, setQty } = useBag()
  const ref = useRef<HTMLDialogElement>(null)
  const path = usePathname()
  const [note, setNote] = useState('')

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    if (!open) setNote('')
  }, [open])
  useEffect(() => setOpen(false), [path, setOpen])

  return (
    <dialog
      ref={ref}
      className="bag"
      aria-labelledby="bag-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === e.currentTarget && setOpen(false)}
    >
      <div className="bag-in">
        <div className="bag-head">
          <h2 id="bag-title">Your bag</h2>
          <button onClick={() => setOpen(false)}>Close</button>
        </div>
        {lines.length === 0 ? (
          <p className="bag-none">Nothing in here yet.</p>
        ) : (
          <>
            <ul className="bag-lines">
              {lines.map((l) => {
                const p = byId(l.id)
                if (!p) return null
                return (
                  <li key={l.id + l.size}>
                    <Link href={hrefOf(p)} tabIndex={-1} aria-hidden><Image src={p.front} alt="" width={84} height={84} /></Link>
                    <div>
                      <Link href={hrefOf(p)}>{p.name}</Link>
                      <p>Size {l.size}</p>
                      <div className="qty">
                        <button aria-label={`One fewer ${p.name}`} onClick={() => setQty(l.id, l.size, l.qty - 1)}>−</button>
                        <span aria-label="Quantity">{l.qty}</span>
                        <button aria-label={`One more ${p.name}`} disabled={l.qty >= MAX_QTY} onClick={() => setQty(l.id, l.size, l.qty + 1)}>+</button>
                      </div>
                    </div>
                    <span className="bag-price">{money(p.price * l.qty)}</span>
                  </li>
                )
              })}
            </ul>
            <div className="bag-foot">
              <p><span>Total</span><span>{money(totalOf(lines, byId))}</span></p>
              <button className="buy" onClick={() => setNote('Checkout is not set up yet.')}>Check out</button>
              <p role="status" className="bag-note">{note}</p>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
