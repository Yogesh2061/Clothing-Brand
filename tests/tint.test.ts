import { expect, test } from 'vitest'
import { plain, tintFrom } from '@/lib/tint'

const fill = (...runs: [n: number, rgba: number[]][]) => runs.flatMap(([n, c]) => Array.from({ length: n }, () => c).flat())

test('finds the colour and ignores the white sole and the empty background', () => {
  const t = tintFrom(fill([50, [30, 60, 200, 255]], [40, [250, 250, 250, 255]], [500, [255, 0, 0, 0]]))
  expect(t.hue).toBeGreaterThan(215)
  expect(t.hue).toBeLessThan(240)
})
test('a red that straddles the start of the wheel stays red', () => {
  const { hue } = tintFrom(fill([50, [220, 30, 34, 255]], [10, [220, 34, 30, 255]]))
  expect(Math.min(hue, 360 - hue)).toBeLessThan(5)
})
test('a grey shoe, or nothing at all, is plain', () => {
  expect(tintFrom(fill([50, [90, 90, 92, 255]]))).toEqual(plain)
  expect(tintFrom([])).toEqual(plain)
})
