import { redirect } from 'next/navigation'
import { brand } from '@/data/brand'
import { isAdmin, passwordIsSet } from '@/lib/admin'
import { LoginForm } from '@/components/admin/LoginForm'

export default async function Login() {
  if (await isAdmin()) redirect('/admin')
  return (
    <main className="login">
      <div>
        <p className="mark">{brand.name}</p>
        <h1>Shop admin</h1>
        {passwordIsSet() ? (
          <LoginForm />
        ) : (
          <p>No password has been set up yet. Add <code>ADMIN_PASSWORD</code> (12 characters or more) to the <code>.env.local</code> file, then restart the site.</p>
        )}
      </div>
    </main>
  )
}
