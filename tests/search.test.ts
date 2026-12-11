import { expect, it } from 'vitest'
import { types, type Product } from '../data/catalog'
import { samples } from '../data/samples'
import { ideasFor, search, slips } from '../lib/search'

const shop = samples.map((s) => ({ ...s, kind: types[s.type].kind, clips: types[s.type].clips, front: '', back: '' })) as Product[]
const find = (q: string) => search(shop, q).map((p) => p.id)

it('finds nothing for nothing', () => {
  expect(['', '  ', 'the', '!!', 'spaceship'].map((q) => find(q).length)).toEqual([0, 0, 0, 0, 0])
})
it('matches names as they are typed, and puts them first', () => {
  for (const q of ['hoo', 'hoodie', 'HOODIES', 'hóodie']) expect(find(q)[0]).toBe('pullover-hoodie')
  expect(find('black')[0]).toBe('bar-runner-black')
  expect(find('jeans')[0]).toBe('straight-jean')
})
it('knows other words for things', () => {
  expect(find('pants').sort()).toEqual(['cargo-pant', 'straight-jean'])
  for (const q of ['t-shirt', 'T shirts', 'tshirt']) expect(find(q)).toEqual(['boxy-tee'])
  expect(find('shoes')).toHaveLength(3)
  expect(find('gray')[0]).toBe('pullover-hoodie')
  expect(find('blue pants')).toEqual(['straight-jean'])
})
it('forgives spelling', () => {
  expect(find('hoddie')).toEqual(['pullover-hoodie'])
  expect(find('snekaers')).toHaveLength(3)
  expect(find('jaket')).toContain('zip-jacket')
  expect(slips('ab', 'ba')).toBe(1)
})
it('needs every word', () => {
  expect(find('green jacket')).toEqual(['track-top'])
  expect(find('pink hoodie')).toEqual([])
})
it('understands prices and sizes', () => {
  expect(find('under $100')).toEqual(['boxy-tee'])
  expect(find('jacket over 200')).toEqual(['zip-jacket'])
  expect(find('size 32').sort()).toEqual(['cargo-pant', 'straight-jean'])
})
it('only offers searches that find something', () => {
  for (const idea of ideasFor(shop)) expect(find(idea).length, idea).toBeGreaterThan(0)
  expect(ideasFor([])).toEqual([])
})
