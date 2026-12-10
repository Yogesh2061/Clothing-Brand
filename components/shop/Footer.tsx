import Link from 'next/link'
import { brand } from '@/data/brand'

export function Footer() {
  return (
    <footer className="footer">
      <p className="footer-name">{brand.name}</p>
      <ul>
        <li><Link href="/#products">Products</Link></li>
        <li><Link href="/#outfit">Outfits</Link></li>
        <li><Link href="/#sneakers">Sneakers</Link></li>
      </ul>
      <p className="footer-credit">
        Sneaker model: <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe">Materials Variants Shoe</a> by Shopify, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, resized.
      </p>
    </footer>
  )
}
