'use client'
import { Suspense, useEffect, useState } from 'react'
import type { Product } from '@/data/catalog'
import { useProducts } from '@/components/shop/Shop'
import { wrap } from '@/lib/stage'
import { Garment } from './Garment'
import { Drive } from './Motion'
import { Rail } from './Rail'
import { Room } from './Room'
import { Ready, Reflections, Stage3D } from './Stage3D'

/** The clothes rail. Sneakers are never loaded here. */
export default function RailCanvas({ product, onReady }: { product: Product; onReady: () => void }) {
  const { clothing } = useProducts()
  const at = clothing.indexOf(product)
  // The piece being left stays up until it has slid away.
  const [leaving, setLeaving] = useState(at)
  const [first, setFirst] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setLeaving(at), 1500)
    return () => clearTimeout(t)
  }, [at])

  // Only the piece on show and its neighbours are loaded, however many the shop sells.
  const n = clothing.length
  const hung = clothing.filter((_, i) => i === at || i === leaving || (!first && (i === wrap(at - 1, n) || i === wrap(at + 1, n))))

  return (
    <Stage3D kind="clothing">
      <Reflections strength={0.07} />
      <Suspense fallback={null}>
        <Room />
      </Suspense>
      <Drive product={product} />
      <Rail />
      {hung.map((p) => (
        <Suspense key={p.id} fallback={null}>
          <Garment product={p} index={clothing.indexOf(p)} count={n} />
          {p === product && <Ready onReady={onReady} then={() => setFirst(false)} />}
        </Suspense>
      ))}
    </Stage3D>
  )
}
