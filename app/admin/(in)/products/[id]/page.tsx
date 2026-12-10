import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/admin'
import { stockById } from '@/lib/store'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const product = stockById((await params).id)
  if (!product) notFound()
  return <ProductForm key={product.id} product={product} />
}
