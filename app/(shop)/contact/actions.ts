'use server'

import { readMessage } from '@/lib/message'
import { addMessage, messagesSince } from '@/lib/store'

export type Sent = { ok: true } | { ok: false; error: string }

export async function sendMessage(_: Sent | null, form: FormData): Promise<Sent> {
  // A field people cannot see. Only robots fill it in, and they are told it worked.
  if (form.get('extra')) return { ok: true }
  const read = readMessage(form)
  if ('error' in read) return { ok: false, error: read.error }
  try {
    if (messagesSince(Date.now() - 3600_000) >= 40) return { ok: false, error: 'We’re getting a lot of messages right now. Try again in an hour.' }
    addMessage(read.message)
  } catch (e) {
    console.error('Saving a message failed', e)
    return { ok: false, error: 'Your message wasn’t sent. Try again in a minute.' }
  }
  return { ok: true }
}
