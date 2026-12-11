import type { Product } from '@/data/catalog'

export const outfitParts = (products: Product[]) =>
  [
    { key: 'top', word: 'top', name: 'Top', list: products.filter((p) => p.kind === 'clothing' && !p.clips) },
    { key: 'leg', word: 'trousers', name: 'Trousers', list: products.filter((p) => p.clips) },
    { key: 'shoe', word: 'sneakers', name: 'Sneakers', list: products.filter((p) => p.kind === 'sneakers') },
  ].filter((p) => p.list.length)

/** The sections of the shop there is something to put in, and the contact page. */
export function linksFor(products: Product[]) {
  const all = [
    { id: 'clothing', href: '/clothing', label: 'Clothing', on: products.some((p) => p.kind === 'clothing') },
    { id: 'sneakers', href: '/sneakers', label: 'Sneakers', on: products.some((p) => p.kind === 'sneakers') },
    { id: 'outfit', href: '/#outfit', label: 'Outfits', on: outfitParts(products).length > 1 },
  ]
  all.push({ id: 'contact', href: '/contact', label: 'Contact', on: true })
  return all.filter((l) => l.on)
}
