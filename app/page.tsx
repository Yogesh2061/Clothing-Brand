import { Catalogue } from '@/components/shop/Catalogue'
import { Outfit } from '@/components/shop/Outfit'
import { Runner } from '@/components/shop/Runner'
import { Hero } from '@/components/shop/Hero'

export default function Home() {
  return (
    <>
      <Hero />
      <Catalogue />
      <Outfit />
      <Runner />
    </>
  )
}
