import { expect, it } from 'vitest'
import { addLine, countOf, MAX_QTY, stillSold, totalOf, type BagLine } from '../lib/bag'
import { samples } from '../data/samples'

const byId = (id: string) => samples.find((p) => p.id === id)

it('stacks the same size and keeps sizes apart', () => {
  let l: BagLine[] = []
  l = addLine(l, 'boxy-tee', 'M')
  l = addLine(l, 'boxy-tee', 'M')
  l = addLine(l, 'boxy-tee', 'L')
  expect(l).toEqual([{ id: 'boxy-tee', size: 'M', qty: 2 }, { id: 'boxy-tee', size: 'L', qty: 1 }])
  expect(countOf(l)).toBe(3)
  expect(totalOf(l, byId)).toBe(3 * 5800)
})
it('caps the quantity and ignores unknown products in the total', () => {
  let l: BagLine[] = []
  for (let i = 0; i < 30; i++) l = addLine(l, 'zip-jacket', 'S')
  expect(l[0].qty).toBe(MAX_QTY)
  expect(totalOf([{ id: 'gone', size: 'M', qty: 2 }], byId)).toBe(0)
})
it('drops pieces and sizes that are no longer sold', () => {
  const l = [{ id: 'boxy-tee', size: 'M', qty: 1 }, { id: 'boxy-tee', size: 'XXL', qty: 1 }, { id: 'gone', size: 'M', qty: 1 }]
  expect(stillSold(l, samples)).toEqual([l[0]])
})
