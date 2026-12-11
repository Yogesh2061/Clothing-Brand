'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { hrefOf } from '@/data/catalog'
import { money } from '@/data/brand'
import { ideasFor, search } from '@/lib/search'
import { ProductTile } from './Piece'
import { useProducts } from './Shop'

const PAGE_BOX = 'search-page-box'
const resultsAt = (q: string) => `/search?q=${encodeURIComponent(q.trim())}`
const count = (n: number) => (n === 1 ? '1 piece' : `${n} pieces`)

const Glass = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="9.5" cy="9.5" r="6.5" /><path d="m14.5 14.5 5 5" /></svg>
)

/** The button in the bar, and the full-screen search it opens. The slash key opens it too. */
export function Search() {
  const { products } = useProducts()
  const router = useRouter()
  const path = usePathname()
  const box = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState('')
  const shut = () => box.current?.close()

  const open = () => {
    const onPage = document.getElementById(PAGE_BOX)
    if (onPage) {
      window.scrollTo({ top: 0 })
      onPage.focus()
    } else if (!document.querySelector('dialog[open]')) {
      box.current?.showModal()
      box.current?.querySelector('input')?.select()
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, select, textarea, dialog')
      const asked = (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) || (e.key === 'k' && (e.metaKey || e.ctrlKey))
      if (!asked) return
      e.preventDefault()
      open()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(shut, [path])

  const now = useDeferredValue(q)
  const found = useMemo(() => search(products, now), [products, now])
  const some = found.slice(0, 8)

  /** Up and down move between the box and the results. */
  const arrows = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const stops = [...box.current!.querySelectorAll<HTMLElement>('.search-box input, .finds a')]
    const at = stops.indexOf(document.activeElement as HTMLElement)
    if (at < 0) return
    e.preventDefault()
    stops[Math.min(stops.length - 1, Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)))].focus()
  }

  return (
    <>
      <button className="nav-search" onClick={open} aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="/">
        <Glass />
        <span className="nav-word">Search</span>
      </button>
      <dialog ref={box} className="search" aria-label="Search" onKeyDown={arrows}>
        <button className="search-close" onClick={shut}>Close</button>
        <Box
          value={q}
          onType={setQ}
          onGo={() => {
            if (!q.trim()) return
            shut()
            router.push(resultsAt(q))
          }}
        />
        <p className="search-count" role="status">{now.trim() && found.length > 0 && count(found.length)}</p>
        {found.length === 0 && <Ideas q={now} onPick={setQ} />}
        <ul className="finds">
          {some.map((p) => (
            <li key={p.id}>
              <Link href={hrefOf(p)} onClick={shut}>
                <span className="find-pic"><Image src={p.front} alt="" width={160} height={p.kind === 'sneakers' ? 115 : 192} /></span>
                <span className="find-name">{p.name}</span>
                <span className="find-price">{money(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
        {found.length > some.length && <Link className="solid" href={resultsAt(q)} onClick={shut}>See all {found.length} pieces</Link>}
      </dialog>
    </>
  )
}

/** The results page: something to link to, and to come back to. */
export function SearchResults() {
  const { products } = useProducts()
  const start = useSearchParams().get('q') ?? ''
  const [q, setQ] = useState(start)
  const now = useDeferredValue(q)
  const found = useMemo(() => search(products, now), [products, now])

  const type = (text: string) => {
    setQ(text)
    window.history.replaceState(null, '', text.trim() ? resultsAt(text) : '/search')
  }
  return (
    <section className="search-page">
      <h1 className="sr-only">Search</h1>
      <Box id={PAGE_BOX} value={q} onType={type} onGo={() => (document.activeElement as HTMLElement).blur()} />
      <p className="search-count" role="status">{now.trim() && found.length > 0 && count(found.length)}</p>
      {found.length === 0 && <Ideas q={now} onPick={type} />}
      <ul className="grid-all">
        {found.map((p) => <li key={p.id}><ProductTile product={p} /></li>)}
      </ul>
    </section>
  )
}

type BoxProps = { id?: string; value: string; onType: (q: string) => void; onGo: () => void }

function Box({ id, value, onType, onGo }: BoxProps) {
  return (
    <form
      className="search-box"
      role="search"
      action="/search"
      onSubmit={(e) => {
        e.preventDefault()
        onGo()
      }}
    >
      <input
        id={id}
        type="search"
        name="q"
        value={value}
        onChange={(e) => onType(e.target.value)}
        placeholder="Search"
        aria-label="Search the shop"
        enterKeyHint="search"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={80}
      />
    </form>
  )
}

function Ideas({ q, onPick }: { q: string; onPick: (q: string) => void }) {
  const { products } = useProducts()
  const ideas = useMemo(() => ideasFor(products), [products])
  return (
    <div className="ideas">
      {q.trim() && <p role="status">Nothing matches “{q.trim()}”. Try fewer words, or one of these.</p>}
      <ul>
        {ideas.map((idea) => <li key={idea}><button onClick={() => onPick(idea)}>{idea}</button></li>)}
      </ul>
    </div>
  )
}
