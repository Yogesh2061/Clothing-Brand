import type { Metadata } from 'next'
import { brand } from '@/data/brand'
import './admin.css'

export const metadata: Metadata = { title: `${brand.name} admin`, robots: { index: false, follow: false } }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children
}
