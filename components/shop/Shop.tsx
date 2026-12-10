'use client'
import { createContext, useContext, useMemo } from 'react'
import type { Product } from '@/data/catalog'

type Shop = { products: Product[]; clothing: Product[]; sneakers: Product[]; byId: (id: string) => Product | undefined }

const Context = createContext<Shop | null>(null)

/** Hands what is on sale to everything on the page. */
export function ShopProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  const shop = useMemo<Shop>(
    () => ({
      products,
      clothing: products.filter((p) => p.kind === 'clothing'),
      sneakers: products.filter((p) => p.kind === 'sneakers'),
      byId: (id) => products.find((p) => p.id === id),
    }),
    [products],
  )
  return <Context.Provider value={shop}>{children}</Context.Provider>
}

export function useProducts() {
  const shop = useContext(Context)
  if (!shop) throw new Error('useProducts needs a ShopProvider above it')
  return shop
}
