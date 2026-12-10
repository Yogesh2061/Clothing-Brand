import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { brand } from '@/data/brand'
import { onSale } from '@/lib/store'

export const metadata: Metadata = { title: `Sneakers | ${brand.name}` }

/** The layout shows the first piece. */
export default async function SneakersPage() {
  const list = (await onSale()).filter((p) => p.kind === 'sneakers')
  if (!list.length) notFound()
  return null
}
