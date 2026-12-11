import Image from 'next/image'
import Link from 'next/link'
import { hrefOf, type Product } from '@/data/catalog'
import { money } from '@/data/brand'

/** Product picture that turns round on hover. Purely decorative motion, so it is all CSS. */
export function Piece({ product }: { product: Product }) {
  const [w, h] = product.kind === 'sneakers' ? [1200, 860] : [1200, 1440]
  return (
    <span className="piece" data-kind={product.kind} data-cut={product.clips ? 'long' : 'top'}>
      <span className="piece-turn">
        <Image className="piece-front" src={product.front} width={w} height={h} sizes="(max-width: 820px) 46vw, 30vw" alt="" draggable={false} />
        <Image className="piece-back" src={product.back} width={w} height={h} sizes="(max-width: 820px) 46vw, 30vw" alt="" draggable={false} />
      </span>
    </span>
  )
}

export function ProductTile({ product }: { product: Product }) {
  return (
    <Link href={hrefOf(product)} className="tile">
      <Piece product={product} />
      <span className="tile-words">
        <span className="tile-name">{product.name}</span>
        <span className="tile-price">{money(product.price)}</span>
      </span>
    </Link>
  )
}
