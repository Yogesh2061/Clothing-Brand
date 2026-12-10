import type { Metadata, Viewport } from 'next'
import { Big_Shoulders, Schibsted_Grotesk, Yellowtail } from 'next/font/google'
import { brand } from '@/data/brand'
import { BagDrawer } from '@/components/shop/BagDrawer'
import { Footer } from '@/components/shop/Footer'
import { Nav } from '@/components/shop/Nav'
import './globals.css'

const display = Big_Shoulders({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-display' })
const text = Schibsted_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-text' })
const neon = Yellowtail({ subsets: ['latin'], weight: '400', variable: '--font-neon' })

export const metadata: Metadata = { title: brand.title, description: brand.description }
export const viewport: Viewport = { themeColor: '#0d0405' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${neon.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <BagDrawer />
      </body>
    </html>
  )
}
