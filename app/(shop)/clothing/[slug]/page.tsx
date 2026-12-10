import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { More } from '@/components/shop/More'
import { brand } from '@/data/brand'
import { onSale } from '@/lib/store'

type Props = { params: Promise<{ slug: string }> }

const clothing = async () => (await onSale()).filter((p) => p.kind === 'clothing')

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = (await clothing()).find((x) => x.id === slug)
  return p ? { title: `${p.name} | ${brand.name}`, description: p.line } : {}
}

export default async function ClothingProductPage({ params }: Props) {
  const { slug } = await params
  const list = await clothing()
  const at = list.findIndex((p) => p.id === slug)
  if (at < 0) notFound()
  return <More list={list} after={at} />
}
