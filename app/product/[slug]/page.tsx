import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { brand } from '@/data/brand'
import { productById, products } from '@/data/catalog'
import { wrap } from '@/lib/stage'
import { ProductTile } from '@/components/shop/Piece'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => products.map((p) => ({ slug: p.id }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productById((await params).slug)
  return p ? { title: `${p.name} | ${brand.name}`, description: p.line } : {}
}

export default async function ProductPage({ params }: Props) {
  const product = productById((await params).slug)
  if (!product) notFound()
  const at = products.indexOf(product)
  const more = [1, 2, 3, 4].map((i) => products[wrap(at + i, products.length)])
  return (
    <section className="more" data-kind={product.kind}>
      <h2>More products</h2>
      <ul className="grid-more">
        {more.map((p) => (
          <li key={p.id}><ProductTile product={p} /></li>
        ))}
      </ul>
    </section>
  )
}
