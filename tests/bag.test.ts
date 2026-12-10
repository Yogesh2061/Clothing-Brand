import { expect, it } from 'vitest'
import { addLine, countOf, MAX_QTY, totalOf, type BagLine } from '../lib/bag'
import { products } from '../data/catalog'

it('stacks the same size and keeps sizes apart', () => {
  let l: BagLine[] = []
  l = addLine(l, 'boxy-tee', 'M')
  l = addLine(l, 'boxy-tee', 'M')
  l = addLine(l, 'boxy-tee', 'L')
  expect(l).toEqual([{ id: 'boxy-tee', size: 'M', qty: 2 }, { id: 'boxy-tee', size: 'L', qty: 1 }])
  expect(countOf(l)).toBe(3)
  expect(totalOf(l)).toBe(3 * 5800)
})
it('caps the quantity and ignores unknown products in the total', () => {
  let l: BagLine[] = []
  for (let i = 0; i < 30; i++) l = addLine(l, 'zip-jacket', 'S')
  expect(l[0].qty).toBe(MAX_QTY)
  expect(totalOf([{ id: 'gone', size: 'M', qty: 2 }])).toBe(0)
})
it('gives every product a unique id', () => {
  expect(new Set(products.map((p) => p.id)).size).toBe(9)
})
