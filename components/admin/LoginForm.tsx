'use client'
import { useActionState } from 'react'
import { login } from '@/app/admin/actions'

export function LoginForm() {
  const [wrong, action, busy] = useActionState(login, null)
  return (
    <form action={action}>
      <label className="field">
        <span>Password</span>
        <input type="password" name="password" autoComplete="current-password" required autoFocus aria-invalid={!!wrong} />
      </label>
      <p role="alert" className="wrong">{wrong}</p>
      <button className="do" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
    </form>
  )
}
