import { types, type ProductType } from '@/data/catalog'

/** What the product form sends. Prices are typed in dollars. */
export type DraftForm = {
  type: string
  name: string
  short: string
  price: string
  line: string
  sizes: string[]
  details: [string, string][]
  photos: string
  hidden: boolean
}

/** "58", "$1,200" or "58.50" in, cents out. */
export function toCents(price: string): number | null {
  const clean = price.trim().replace(/^\$\s*/, '').replace(/,(?=\d{3}(\D|$))/g, '')
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(clean)) return null
  const [whole, part = ''] = clean.split('.')
  return Number(whole) * 100 + Number(part.padEnd(2, '0'))
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Checks everything again on the server: the form is only a courtesy. */
export function readDraft(f: DraftForm) {
  const name = text(f.name, 80)
  const price = toCents(text(f.price, 20))
  const list = Array.isArray(f.sizes) ? f.sizes : []
  const sizes = [...new Set(list.map((s) => text(s, 12)).filter(Boolean))].slice(0, 20)
  const pairs = Array.isArray(f.details) ? f.details : []
  const details = pairs.map((d): [string, string] => [text(d?.[0], 30), text(d?.[1], 120)]).filter(([k, v]) => k && v).slice(0, 8)
  if (!Object.hasOwn(types, f.type)) return { error: 'Choose what kind of piece it is.' }
  if (!name) return { error: 'Give the product a name.' }
  if (!price) return { error: 'Enter a price, such as 58 or 58.50.' }
  if (!sizes.length) return { error: 'Add at least one size. For something that only comes in one, add “One size”.' }
  if (!text(f.photos, 60)) return { error: 'Add a front and a back photo.' }
  return {
    draft: {
      type: f.type as ProductType, name, price, sizes, details,
      short: text(f.short, 24) || name.split(/\s+/).pop()!,
      line: text(f.line, 400), photos: text(f.photos, 60), hidden: f.hidden === true,
    },
  }
}
