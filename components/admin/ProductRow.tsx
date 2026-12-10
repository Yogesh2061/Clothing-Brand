'use client'
import Link from 'next/link'
import { useTransition } from 'react'
import { types } from '@/data/catalog'
import { money } from '@/data/brand'
import type { Stock } from '@/lib/store'
import { deleteSamples, hideProduct, moveProduct } from '@/app/admin/actions'

export function ProductRow({ product: p, first, last }: { product: Stock; first: boolean; last: boolean }) {
  const [busy, start] = useTransition()
  return (
    <li className="row" data-hidden={p.hidden || undefined} data-busy={busy || undefined}>
      <div className="order">
        <button disabled={first || busy} onClick={() => start(() => moveProduct(p.id, -1))} aria-label={`Move ${p.name} up`}><Chevron /></button>
        <button disabled={last || busy} onClick={() => start(() => moveProduct(p.id, 1))} aria-label={`Move ${p.name} down`}><Chevron down /></button>
      </div>
      <Link href={`/admin/products/${p.id}`} className="row-main">
        <span className="pic"><img src={p.front} alt="" width={72} height={72} /></span>
        <span className="row-words">
          <strong>{p.name}</strong>
          <span>{types[p.type].label}{p.sample && ', sample'}</span>
        </span>
      </Link>
      <span className="row-price">{money(p.price)}</span>
      <label className="switch">
        <input type="checkbox" checked={!p.hidden} disabled={busy} onChange={() => start(() => hideProduct(p.id, !p.hidden))} aria-label={`Show ${p.name} in the shop`} />
        <span>{p.hidden ? 'Hidden' : 'In shop'}</span>
      </label>
    </li>
  )
}

/** The stand-in products, and the way to be rid of them. */
export function SamplesNote({ count }: { count: number }) {
  const [busy, start] = useTransition()
  const what = count === 1 ? '1 sample product' : `${count} sample products`
  return (
    <div className="note">
      <p>The shop still has {what}. Delete {count === 1 ? 'it' : 'them'} once your own are in.</p>
      <button disabled={busy} onClick={() => confirm(`Delete ${what}? This can’t be undone.`) && start(() => deleteSamples())}>
        {busy ? 'Deleting' : 'Delete samples'}
      </button>
    </div>
  )
}

const Chevron = ({ down }: { down?: boolean }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d={down ? 'M2 5l5 5 5-5' : 'M2 9l5-5 5 5'} /></svg>
)
