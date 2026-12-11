import type { Metadata } from 'next'
import { Contact } from '@/components/shop/Contact'
import { brand } from '@/data/brand'

export const metadata: Metadata = { title: `Contact | ${brand.name}`, description: 'Ask about an order, a size or a piece.' }

export default function ContactPage() {
  return <Contact />
}
