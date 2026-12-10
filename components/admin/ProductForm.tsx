'use client'
import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'
import { hrefOf, types, type ProductType } from '@/data/catalog'
import { money } from '@/data/brand'
import { toCents, type DraftForm } from '@/lib/draft'
import type { Stock } from '@/lib/store'
import { deleteProduct, saveProduct } from '@/app/admin/actions'
import { PhotoFields, type Photos } from './PhotoFields'

const startingDetails: [string, string][] = [['Fabric', ''], ['Fit', ''], ['Care', '']]

export function ProductForm({ product }: { product?: Stock }) {
  const [form, setForm] = useState<DraftForm>(() => ({
    type: product?.type ?? 'tee',
    name: product?.name ?? '',
    short: product?.short ?? '',
    price: product ? (product.price / 100).toFixed(product.price % 100 ? 2 : 0) : '',
    line: product?.line ?? '',
    sizes: product?.sizes ?? [...types.tee.sizes],
    details: product?.details.length ? product.details : startingDetails,
    photos: product?.photos ?? '',
    hidden: product?.hidden ?? false,
  }))
  const [photos, setPhotos] = useState<Photos | null>(product ? { id: product.photos, front: product.front, back: product.back, sample: product.sample } : null)
  const [cutting, setCutting] = useState(false)
  const [error, setError] = useState('')
  const [saving, start] = useTransition()
  const changed = useRef(false)

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (changed.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const set = (part: Partial<DraftForm>) => {
    changed.current = true
    setError('')
    setForm((f) => ({ ...f, ...part }))
  }
  const type = form.type as ProductType
  const pickType = (to: ProductType) => {
    // Standard sizes follow the type; sizes typed by hand are left alone.
    const standard = form.sizes.join() === types[type].sizes.join()
    set({ type: to, ...(standard && { sizes: [...types[to].sizes] }) })
  }
  const save = () =>
    start(async () => {
      changed.current = false
      const answer = await saveProduct(product?.id ?? null, { ...form, photos: photos?.id ?? '' }).catch((e) => {
        // A redirect after saving arrives as an error and must carry on.
        if (e && typeof e === 'object' && 'digest' in e && String(e.digest).startsWith('NEXT_')) throw e
        return { error: 'That didn’t save. Check your connection and try again.' }
      })
      if (answer?.error) {
        changed.current = true
        setError(answer.error)
      }
    })

  const cents = toCents(form.price)
  return (
    <>
      <Link href="/admin" className="back">All products</Link>
      <div className="head"><h1>{product ? product.name : 'New product'}</h1></div>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!cutting && !saving) save()
        }}
      >
        <div className="photos">
          <PhotoFields
            type={type}
            photos={photos}
            onPhotos={(p) => {
              changed.current = true
              setError('')
              setPhotos(p)
            }}
            onBusy={setCutting}
          />
        </div>

        <div className="fields">
          <label className="field">
            <span>Kind of piece</span>
            <select value={type} onChange={(e) => pickType(e.target.value as ProductType)}>
              {Object.entries(types).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Name</span>
            <input value={form.name} maxLength={80} required placeholder="Heavy Boxy Tee" onChange={(e) => set({ name: e.target.value })} />
          </label>
          <div className="pair">
            <label className="field">
              <span>Price in dollars</span>
              <input value={form.price} inputMode="decimal" required placeholder="58" onChange={(e) => set({ price: e.target.value })} aria-describedby="price-note" />
              <small id="price-note">{form.price && (cents ? `Shows as ${money(cents)}` : 'Type a number, such as 58 or 58.50')}</small>
            </label>
            <label className="field">
              <span>Short name</span>
              <input value={form.short} maxLength={24} placeholder="Tee" onChange={(e) => set({ short: e.target.value })} />
              <small>One word, for small buttons</small>
            </label>
          </div>
          <label className="field">
            <span>Description</span>
            <textarea value={form.line} rows={3} maxLength={400} placeholder="One or two sentences on what makes it good." onChange={(e) => set({ line: e.target.value })} />
          </label>
          <Sizes sizes={form.sizes} onChange={(sizes) => set({ sizes })} />
          <fieldset className="field">
            <legend>Details</legend>
            <div className="details">
              {form.details.map(([k, v], i) => {
                const put = (d: [string, string]) => set({ details: form.details.map((x, n) => (n === i ? d : x)) })
                return (
                  <div key={i}>
                    <input value={k} maxLength={30} aria-label={`Detail ${i + 1} label`} placeholder="Fabric" onChange={(e) => put([e.target.value, v])} />
                    <input value={v} maxLength={120} aria-label={`Detail ${i + 1}: ${k || 'text'}`} placeholder={k === 'Fabric' ? '9 oz cotton jersey' : ''} onChange={(e) => put([k, e.target.value])} />
                    <button type="button" className="x" aria-label={`Remove detail ${i + 1}`} onClick={() => set({ details: form.details.filter((_, n) => n !== i) })}>×</button>
                  </div>
                )
              })}
            </div>
            {form.details.length < 8 && <button type="button" className="quiet" onClick={() => set({ details: [...form.details, ['', '']] })}>Add a detail</button>}
          </fieldset>
          <label className="switch">
            <input type="checkbox" checked={!form.hidden} onChange={(e) => set({ hidden: !e.target.checked })} />
            <span>Show in the shop</span>
          </label>

          <div className="foot">
            <button className="do" disabled={cutting || saving}>{saving ? 'Saving' : product ? 'Save changes' : 'Add product'}</button>
            {product && !product.hidden && <a className="quiet" href={hrefOf(product)}>View in shop</a>}
            {product && (
              <button
                type="button"
                className="delete"
                disabled={saving}
                onClick={() => {
                  if (!confirm(`Delete ${product.name}? This can’t be undone.`)) return
                  changed.current = false
                  start(() => deleteProduct(product.id))
                }}
              >
                Delete product
              </button>
            )}
          </div>
          <p role="alert" className="wrong">{error}</p>
        </div>
      </form>
    </>
  )
}

function Sizes({ sizes, onChange }: { sizes: string[]; onChange: (s: string[]) => void }) {
  const [next, setNext] = useState('')
  const add = () => {
    const s = next.trim()
    if (s && !sizes.includes(s)) onChange([...sizes, s])
    setNext('')
  }
  return (
    <fieldset className="field">
      <legend>Sizes in stock</legend>
      <div className="sizes">
        {sizes.map((s) => (
          <button key={s} type="button" onClick={() => onChange(sizes.filter((x) => x !== s))} aria-label={`Remove size ${s}`}>{s} <span aria-hidden>×</span></button>
        ))}
        <input
          value={next}
          maxLength={12}
          placeholder="Add size"
          aria-label="Add a size"
          onChange={(e) => setNext(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            add()
          }}
        />
      </div>
    </fieldset>
  )
}
