import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

const COOKIE = 'afterhours-admin'
const WEEK = 60 * 60 * 24 * 7

/** Set in .env.local or by the host. Too short counts as not set. */
const password = () => {
  const p = process.env.ADMIN_PASSWORD ?? ''
  return p.length >= 12 ? p : null
}
export const passwordIsSet = () => password() !== null

const digest = (s: string) => createHash('sha256').update(s).digest()
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b))
/** Made from the password, so changing the password signs everyone out. */
const sign = (until: string, secret: string) => createHmac('sha256', `afterhours ${secret}`).update(until).digest('base64url')

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value
  const secret = password()
  if (!value || !secret) return false
  const [until, mark] = value.split('.')
  return same(mark ?? '', sign(until, secret)) && Number(until) > Date.now()
}

/** Every admin page and action starts with this. Hiding the buttons is not protection. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login')
}

// Guesses are counted for everyone together, since addresses are easy to fake.
const guesses = { count: 0, since: 0 }

export async function signIn(guess: string): Promise<string | null> {
  const secret = password()
  if (!secret) return 'No admin password has been set up yet.'
  if (Date.now() - guesses.since > 15 * 60_000) Object.assign(guesses, { count: 0, since: Date.now() })
  if (guesses.count >= 20) return 'Too many wrong passwords. Try again in 15 minutes.'
  if (!same(guess, secret)) {
    guesses.count++
    return 'That password isn’t right.'
  }
  const until = String(Date.now() + WEEK * 1000)
  const secure = (await headers()).get('x-forwarded-proto') === 'https'
  ;(await cookies()).set(COOKIE, `${until}.${sign(until, secret)}`, { httpOnly: true, sameSite: 'lax', secure, path: '/admin', maxAge: WEEK })
  return null
}

export async function signOut() {
  ;(await cookies()).delete({ name: COOKIE, path: '/admin' })
}
