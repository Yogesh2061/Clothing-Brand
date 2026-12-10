import { BagDrawer } from '@/components/shop/BagDrawer'
import { Footer } from '@/components/shop/Footer'
import { Nav } from '@/components/shop/Nav'
import { ShopProvider } from '@/components/shop/Shop'
import { onSale } from '@/lib/store'
import './globals.css'

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const products = await onSale()
  return (
    <ShopProvider products={products}>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">{children}</main>
      <Footer products={products} />
      <BagDrawer />
    </ShopProvider>
  )
}
