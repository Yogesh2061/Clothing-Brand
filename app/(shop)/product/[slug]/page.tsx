import { notFound, redirect } from 'next/navigation'
import { hrefOf } from '@/data/catalog'
import { onSale } from '@/lib/store'

/** Where products used to live. Old links carry on to the right section. */
export default async function OldProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = (await onSale()).find((x) => x.id === slug)
  if (!p) notFound()
  redirect(hrefOf(p))
}
