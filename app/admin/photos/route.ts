import { types } from '@/data/catalog'
import { isAdmin } from '@/lib/admin'
import { cutOut } from '@/lib/photos'

const MAX = 25 * 1024 * 1024
const no = (error: string, status = 400) => Response.json({ error }, { status })

/** Takes the two photos from the product form and answers with the cut-out set. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return no('You’ve been signed out. Sign in again in another tab, then retry.', 401)
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return no('That request didn’t come from the admin.', 403)
  if (!(Number(req.headers.get('content-length')) <= MAX * 2 + 100_000)) return no('Those photos are too big. Keep each one under 25 MB.', 413)

  const form = await req.formData().catch(() => null)
  const type = String(form?.get('type') ?? '')
  if (!form || !Object.hasOwn(types, type)) return no('Choose what kind of piece it is first.')
  const read = async (key: string) => {
    const f = form.get(key)
    return f instanceof File && f.size ? new Uint8Array(await f.arrayBuffer()) : undefined
  }
  const made = await cutOut({ type, front: await read('front'), back: await read('back'), from: String(form.get('from') ?? '') || undefined })
  return Response.json(made, { status: 'error' in made ? 422 : 200 })
}
