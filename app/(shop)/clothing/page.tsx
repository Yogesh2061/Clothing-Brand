import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { More } from '@/components/shop/More'
import { brand } from '@/data/brand'
import { onSale } from '@/lib/store'

export const metadata: Metadata = { title: `Clothing | ${brand.name}` }

/** The layout shows the first piece. */
export default async function ClothingPage() {
  const list = (await onSale()).filter((p) => p.kind === 'clothing')
  if (!list.length) notFound()
  return <More list={list} after={0} />
}
