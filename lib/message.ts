export type Message = { name: string; email: string; body: string }
export const LONGEST = 1000

/** Checks what came from the contact form. */
export function readMessage(form: FormData): { message: Message } | { error: string } {
  const text = (key: string) => String(form.get(key) ?? '').replace(/\r\n/g, '\n').trim()
  const body = text('message')
  const name = text('name').replace(/\s+/g, ' ')
  const email = text('email')
  if (!body) return { error: 'Write a message first.' }
  if (body.length > LONGEST) return { error: `Keep your message under ${LONGEST} characters.` }
  if (!name || name.length > 80) return { error: 'Add your name.' }
  if (email.length > 200 || !/^[^\s@<>?&,;:"]+@[^\s@<>?&,;:"]+\.[^\s@<>?&,;:"]+$/.test(email)) return { error: 'Check your email address.' }
  return { message: { name, email, body } }
}
