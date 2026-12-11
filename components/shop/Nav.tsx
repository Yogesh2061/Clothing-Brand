'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { brand } from '@/data/brand'
import { countOf, useBag } from '@/lib/bag'
import { linksFor } from '@/lib/sections'
import { Search } from './Search'
import { useProducts } from './Shop'

export function Nav() {
  const { products } = useProducts()
  const links = useMemo(() => linksFor(products), [products])
  const count = useBag((s) => countOf(s.lines))
  const setOpen = useBag((s) => s.setOpen)
  const path = usePathname()
  const home = path === '/'
  const [scrolled, setScrolled] = useState(false)
  const [onSign, setOnSign] = useState(true)
  const [section, setSection] = useState<string>()
  const [hover, setHover] = useState<string>()
  const menu = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    // Anything taken off sale since the last visit leaves the bag.
    Promise.resolve(useBag.persist.rehydrate()).then(() => useBag.getState().keepOnly(products))
  }, [products])
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 80)
      // The shop sign already says the name, so the bar waits until it has gone past.
      setOnSign(window.scrollY < window.innerHeight * 0.45)
      const line = window.innerHeight * 0.4
      setSection(['outfit', 'sneakers'].filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line).pop())
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [path, links])

  const here = home ? section : path.split('/')[1]
  const lit = hover ?? here
  const shut = () => menu.current?.close()

  return (
    <header className="nav" data-scrolled={scrolled || undefined} data-sign={(home && onSign) || undefined}>
      <button className="nav-menu" onClick={() => menu.current?.showModal()} aria-haspopup="dialog">
        <svg width="22" height="14" viewBox="0 0 22 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M1 2h20M1 12h13" /></svg>
        <span>Menu</span>
      </button>
      <nav className="nav-links" aria-label="Shop" onMouseLeave={() => setHover(undefined)}>
        {links.map(({ id, href, label }) => (
          <Link key={id} href={href} aria-current={here === id || undefined} data-lit={lit === id || undefined} onMouseEnter={() => setHover(id)}>
            {label}
            {lit === id && <motion.span className="nav-tube" layoutId="nav-tube" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          </Link>
        ))}
      </nav>
      <Link href="/" className="nav-name">{brand.name}</Link>
      <div className="nav-right">
      <Search />
      <button className="nav-bag" onClick={() => setOpen(true)} aria-label={`Open bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
        <svg className="nav-sack" width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M2 7h16l-1 13H3zM6.5 9V5a3.5 3.5 0 0 1 7 0v4" /></svg>
        <span className="nav-word">Bag</span>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            className="nav-count"
            data-full={count > 0}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </button>
      </div>

      <dialog ref={menu} className="menu" aria-label="Menu">
        <button className="menu-close" onClick={shut}>Close</button>
        <ul>
          {links.map(({ id, href, label }, i) => (
            <li key={id} style={{ '--i': i } as React.CSSProperties}>
              <Link href={href} onClick={shut}>{label}</Link>
            </li>
          ))}
        </ul>
        <p className="menu-tag" aria-hidden>{brand.tagline}</p>
      </dialog>
    </header>
  )
}
