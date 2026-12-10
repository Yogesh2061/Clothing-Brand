import { requireAdmin } from '@/lib/admin'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function NewProduct() {
  await requireAdmin()
  return <ProductForm />
}
