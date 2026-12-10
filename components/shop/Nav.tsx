'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { brand } from '@/data/brand'
import { productById } from '@/data/catalog'
import { countOf, useBag } from '@/lib/bag'

const links = [['products', 'Products'], ['outfit', 'Outfits'], ['sneakers', 'Sneakers']] as const

export function Nav() {
  const count = useBag((s) => countOf(s.lines))
  const setOpen = useBag((s) => s.setOpen)
  const path = usePathname()
  const home = path === '/'
  const [scrolled, setScrolled] = useState(false)
  const [onSign, setOnSign] = useState(true)
  const [section, setSection] = useState<string>()
  const [hover, setHover] = useState<string>()
  const menu = useRef<HTMLDialogElement>(null)

  useEffect(() => void useBag.persist.rehydrate(), [])
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 80)
      // The shop sign already says the name, so the bar waits until it has gone past.
      setOnSign(window.scrollY < window.innerHeight * 0.45)
      const line = window.innerHeight * 0.4
      setSection(links.map(([id]) => id).filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line).pop())
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [path])

  const shown = productById(path.split('/').pop() ?? '')
  const here = home ? section : shown && (shown.kind === 'sneakers' ? 'sneakers' : 'products')
  const lit = hover ?? here
  const shut = () => menu.current?.close()

  return (
    <header className="nav" data-scrolled={scrolled || undefined} data-sign={(home && onSign) || undefined}>
      <button className="nav-menu" onClick={() => menu.current?.showModal()} aria-haspopup="dialog">
        <svg width="22" height="14" viewBox="0 0 22 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M1 2h20M1 12h13" /></svg>
        <span>Menu</span>
      </button>
      <nav className="nav-links" aria-label="Shop" onMouseLeave={() => setHover(undefined)}>
        {links.map(([id, label]) => (
          <Link key={id} href={`/#${id}`} aria-current={here === id || undefined} data-lit={lit === id || undefined} onMouseEnter={() => setHover(id)}>
            {label}
            {lit === id && <motion.span className="nav-tube" layoutId="nav-tube" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          </Link>
        ))}
      </nav>
      <Link href="/" className="nav-name">{brand.name}</Link>
      <button className="nav-bag" onClick={() => setOpen(true)} aria-label={`Open bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
        <span>Bag</span>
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

      <dialog ref={menu} className="menu" aria-label="Menu">
        <button className="menu-close" onClick={shut}>Close</button>
        <ul>
          {links.map(([id, label], i) => (
            <li key={id} style={{ '--i': i } as React.CSSProperties}>
              <Link href={`/#${id}`} onClick={shut}>{label}</Link>
            </li>
          ))}
        </ul>
        <p className="menu-tag" aria-hidden>{brand.tagline}</p>
      </dialog>
    </header>
  )
}
