import { types, type Product, type ProductType } from '@/data/catalog'

/** What people call each sort of piece, beyond its name. */
const called: Record<ProductType, { chip: string; words: string }> = {
  jacket: { chip: 'Jackets', words: 'jacket coat outerwear zip top' },
  tee: { chip: 'T-shirts', words: 'tee tshirt shirt top' },
  hoodie: { chip: 'Hoodies', words: 'hoodie hoody sweater sweatshirt jumper top' },
  trousers: { chip: 'Trousers', words: 'trousers pants bottoms' },
  shorts: { chip: 'Shorts', words: 'shorts bottoms' },
  sneakers: { chip: 'Sneakers', words: 'sneakers shoes trainers runners kicks footwear' },
}
/** Shop words for colours and cloth, and what people type instead. */
const meaning: Record<string, string> = { indigo: 'blue', navy: 'blue', olive: 'green', oxblood: 'red', coral: 'pink', rose: 'pink', bone: 'white cream', denim: 'jeans', jersey: 'cotton' }
const filler = new Set('a an and the for in of or with to my me'.split(' '))

/** "Grey T-Shirts" becomes grey, tshirt. Plurals and spellings are evened out so both sides match. */
function wordsOf(text: string) {
  const plain = text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return (plain.replace(/\bt[\s-]shirt/g, 'tshirt').replace(/\bgray\b/g, 'grey').match(/[a-z0-9]+/g) ?? []).map((w) =>
    w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w,
  )
}

type Entry = { word: string; weight: number }

function entriesOf(p: Product): Entry[] {
  const line = wordsOf(p.line)
  const groups: [string[], number][] = [
    [wordsOf(`${p.name} ${p.short}`), 10],
    [wordsOf(`${called[p.type].words} ${types[p.type].kind}`), 7],
    [line, 4],
    [line.flatMap((w) => wordsOf(meaning[w] ?? '')), 3],
    [wordsOf(p.details.flat().join(' ')), 2],
  ]
  return groups.flatMap(([words, weight]) => words.map((word) => ({ word, weight })))
}

/** How many slips of the finger apart two words are. Two letters swapped counts as one. */
export function slips(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i && j ? 0 : i + j)))
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  return d[a.length][b.length]
}

function closeness(typed: string, entries: Entry[], loose: boolean) {
  let best = 0
  for (const { word, weight } of entries) {
    let fit = 0
    if (word === typed) fit = 1
    else if (word.startsWith(typed)) fit = 0.8
    else if (!loose && weight === 10 && typed.length > 2 && word.includes(typed)) fit = 0.4
    else if (loose && weight >= 7) {
      const allowed = typed.length >= 8 ? 2 : typed.length >= 4 ? 1 : 0
      // Also against the start of the word, since they may still be typing.
      if (allowed && Math.min(slips(typed, word), slips(typed, word.slice(0, typed.length))) <= allowed) fit = 0.3
    }
    best = Math.max(best, fit * weight)
  }
  return best
}

/** Pulls "under $100", "over 50" and "size M" out of what was typed. */
function limitsIn(text: string) {
  let min = 0
  let max = Infinity
  let size: string | undefined
  const rest = text
    .toLowerCase()
    .replace(/\b(?:under|below|less than|up to)\s*\$?\s*(\d+)/g, (_, n) => ((max = n * 100), ' '))
    .replace(/\b(?:over|above|more than|at least)\s*\$?\s*(\d+)/g, (_, n) => ((min = n * 100), ' '))
    .replace(/\bsize\s+(\w+)/g, (_, s) => ((size = s), ' '))
  return { rest, min, max, size }
}

/** Finds pieces, best match first. Every word has to match something. */
export function search(products: Product[], query: string): Product[] {
  const { rest, min, max, size } = limitsIn(query)
  const typed = wordsOf(rest).filter((w) => !filler.has(w))
  const limited = min > 0 || max < Infinity || size !== undefined
  if (!typed.length && !limited) return []

  const shelf = products.map((p) => ({ p, entries: entriesOf(p) }))
  // Spelling is only forgiven when nothing in the shop is spelled that way.
  const loose = new Map(typed.map((w) => [w, !shelf.some((s) => closeness(w, s.entries, false) > 0)]))
  return shelf
    .filter(({ p }) => p.price >= min && p.price <= max && (!size || p.sizes.some((s) => s.toLowerCase() === size)))
    .map(({ p, entries }) => {
      const each = typed.map((w) => closeness(w, entries, loose.get(w)!))
      return { p, score: each.includes(0) ? -1 : each.reduce((a, b) => a + b, 0) }
    })
    .filter((r) => r.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.p)
}

/** Searches worth offering, all of which find something. */
export function ideasFor(products: Product[]) {
  const sorts = (Object.keys(called) as ProductType[]).filter((t) => products.some((p) => p.type === t)).map((t) => called[t].chip)
  return products.some((p) => p.price <= 10000) ? [...sorts, 'Under $100'] : sorts
}
