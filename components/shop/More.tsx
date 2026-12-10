import type { Product } from '@/data/catalog'
import { wrap } from '@/lib/stage'
import { ProductTile } from './Piece'

/** The next few pieces along the rail. */
export function More({ list, after }: { list: Product[]; after: number }) {
  const more = [1, 2, 3, 4].slice(0, list.length - 1).map((i) => list[wrap(after + i, list.length)])
  if (!more.length) return null
  return (
    <section className="more">
      <h2>More clothing</h2>
      <ul className="grid-more">
        {more.map((p) => (
          <li key={p.id}><ProductTile product={p} /></li>
        ))}
      </ul>
    </section>
  )
}
