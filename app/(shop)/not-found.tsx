import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="lost">
      <h1>That piece is gone</h1>
      <Link className="solid" href="/#products">See what’s here</Link>
    </section>
  )
}
