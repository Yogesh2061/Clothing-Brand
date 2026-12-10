import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { brand } from '@/data/brand'
import { onSale } from '@/lib/store'

type Props = { params: Promise<{ slug: string }> }

const sneakers = async () => (await onSale()).filter((p) => p.kind === 'sneakers')

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = (await sneakers()).find((x) => x.id === slug)
  return p ? { title: `${p.name} | ${brand.name}`, description: p.line } : {}
}

export default async function SneakersProductPage({ params }: Props) {
  const { slug } = await params
  const list = await sneakers()
  const at = list.findIndex((p) => p.id === slug)
  if (at < 0) notFound()
  return null
}
