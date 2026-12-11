import Link from 'next/link'
import { brand } from '@/data/brand'
import { requireAdmin } from '@/lib/admin'
import { logout } from '../actions'

export default async function SignedIn({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <>
      <header className="top">
        <Link href="/admin" className="mark">{brand.name}</Link>
        <Link href="/admin/messages">Messages</Link>
        {/* A plain link: the shop has its own styles, so it loads fresh. */}
        <a href="/">View shop</a>
        <form action={logout}><button>Sign out</button></form>
      </header>
      <main className="page">{children}</main>
    </>
  )
}
