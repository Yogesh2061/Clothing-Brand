import type { Metadata, Viewport } from 'next'
import { Big_Shoulders, Schibsted_Grotesk, Yellowtail } from 'next/font/google'
import { brand } from '@/data/brand'

const display = Big_Shoulders({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-display' })
const text = Schibsted_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-text' })
const neon = Yellowtail({ subsets: ['latin'], weight: '400', variable: '--font-neon' })

export const metadata: Metadata = { title: brand.title, description: brand.description }
export const viewport: Viewport = { themeColor: '#0d0405', viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${text.variable} ${neon.variable}`}>
      <body>{children}</body>
    </html>
  )
}
