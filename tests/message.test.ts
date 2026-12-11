import { expect, it } from 'vitest'
import { readMessage } from '../lib/message'

const form = (over: Record<string, string> = {}) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ message: ' Hi\r\nthere ', name: ' Jo  Doe ', email: 'jo@example.com', ...over })) f.set(k, v)
  return f
}
it('tidies a message', () => {
  expect(readMessage(form())).toEqual({ message: { name: 'Jo Doe', email: 'jo@example.com', body: 'Hi\nthere' } })
})
it('refuses one that cannot be answered', () => {
  for (const bad of [{ message: ' ' }, { message: 'x'.repeat(1001) }, { name: '' }, { email: 'jo' }, { email: 'jo@x.y?cc=z' }, { email: 'a@b.c\nd' }] as Record<string, string>[])
    expect(readMessage(form(bad))).toHaveProperty('error')
})
