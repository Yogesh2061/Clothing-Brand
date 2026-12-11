import Image from 'next/image'
import Link from 'next/link'
import { brand } from '@/data/brand'
import type { Product } from '@/data/catalog'
import { linksFor } from '@/lib/sections'

/** Closing up: the shutter comes down as you reach the end, and stops short with the lights still on. */
export function Footer({ products }: { products: Product[] }) {
  // What you can see standing under the shutter.
  const pairs = products.filter((p) => p.kind === 'sneakers').slice(0, 3)
  return (
    <footer className="footer">
      <div className="shopfront" aria-hidden>
        <div className="shopfront-floor">
          {pairs.map((p) => <Image key={p.id} src={p.front} alt="" width={360} height={258} />)}
        </div>
        <div className="shutter">
          <p className="shutter-name">{[...brand.name].map((c, i) => <span key={i}>{c}</span>)}</p>
        </div>
      </div>
      <div className="kerb">
        <p className="kerb-neon">Open all night</p>
        <nav aria-label="Footer">
          <ul>
            {linksFor(products).map(({ id, href, label }) => (
              <li key={id}><Link href={href}>{label}</Link></li>
            ))}
            {brand.contact.instagram && <li><a href={`https://instagram.com/${brand.contact.instagram}`}>Instagram</a></li>}
          </ul>
        </nav>
        <p className="kerb-small">© {new Date().getFullYear()} {brand.title.split(',')[0]}</p>
        {products.some((p) => p.variant) && <p className="kerb-small">
          Sneaker model: <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe">Materials Variants Shoe</a> by Shopify, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, resized.
        </p>}
      </div>
    </footer>
  )
}
