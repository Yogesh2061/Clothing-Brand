import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SearchResults } from '@/components/shop/Search'
import { brand } from '@/data/brand'

export const metadata: Metadata = { title: `Search | ${brand.name}`, robots: { index: false } }

export default function SearchPage() {
  return (
    <Suspense>
      <SearchResults />
    </Suspense>
  )
}
