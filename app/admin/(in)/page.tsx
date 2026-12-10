import Link from 'next/link'
import { requireAdmin } from '@/lib/admin'
import { allStock } from '@/lib/store'
import { ProductRow, SamplesNote } from '@/components/admin/ProductRow'

export default async function Products() {
  await requireAdmin()
  const stock = allStock()
  const samples = stock.filter((p) => p.sample).length
  return (
    <>
      <div className="head">
        <h1>Products</h1>
        <Link href="/admin/products/new" className="do">Add product</Link>
      </div>
      {samples > 0 && <SamplesNote count={samples} />}
      {stock.length === 0 && <p className="none">The shop is empty. Add your first product to open it.</p>}
      <ul className="rows">
        {stock.map((p, i) => (
          <ProductRow key={p.id} product={p} first={i === 0} last={i === stock.length - 1} />
        ))}
      </ul>
    </>
  )
}
