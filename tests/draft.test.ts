import { expect, it } from 'vitest'
import { readDraft, toCents, type DraftForm } from '../lib/draft'

const form: DraftForm = { type: 'tee', name: ' Boxy Tee ', short: '', price: '58', line: '', sizes: ['M', 'M', ' '], details: [['Fabric', ''], ['Fit', 'Boxy']], photos: 'x', hidden: false }

it('reads prices the way people type them', () => {
  expect(['58', '$58.5', ' 1,200.05 ', '0.10'].map(toCents)).toEqual([5800, 5850, 120005, 10])
  expect(['', 'abc', '-5', '5.123', '1e3', '5,00'].map(toCents)).toEqual(Array(6).fill(null))
})
it('tidies a product', () => {
  expect(readDraft(form).draft).toMatchObject({ name: 'Boxy Tee', short: 'Tee', price: 5800, sizes: ['M'], details: [['Fit', 'Boxy']] })
})
it('refuses one with something missing', () => {
  for (const bad of [{ type: 'toString' }, { name: ' ' }, { price: '0' }, { sizes: [] }, { photos: '' }]) expect(readDraft({ ...form, ...bad }).error).toBeTruthy()
})
