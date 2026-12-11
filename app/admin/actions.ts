'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import { types } from '@/data/catalog'
import { requireAdmin, signIn, signOut } from '@/lib/admin'
import { readDraft, type DraftForm } from '@/lib/draft'
import { photosExist } from '@/lib/photos'
import * as store from '@/lib/store'

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const wrong = await signIn(String(form.get('password') ?? ''))
  if (wrong) return wrong
  redirect('/admin')
}

export async function logout() {
  await signOut()
  redirect('/admin/login')
}

/** Adds a product, or changes the one with this id. Answers only if something is wrong. */
export async function saveProduct(id: string | null, form: DraftForm): Promise<{ error: string }> {
  await requireAdmin()
  const read = readDraft(form)
  if (!read.draft) return { error: read.error }
  const { draft } = read
  const old = id === null ? null : store.stockById(id)
  if (id !== null && !old) return { error: 'This product has been deleted.' }
  const keepsSample = old?.sample && draft.photos === store.SAMPLE && types[draft.type].kind === old.kind
  if (!keepsSample && !(await photosExist(draft.photos))) return { error: 'Add a front and a back photo.' }
  if (old) store.changeProduct(old.id, draft)
  else store.addProduct(draft)
  redirect('/admin')
}

export async function hideProduct(id: string, hidden: boolean) {
  await requireAdmin()
  store.hideProduct(id, hidden)
  refresh()
}

export async function moveProduct(id: string, by: -1 | 1) {
  await requireAdmin()
  store.moveProduct(id, by === 1 ? 1 : -1)
  refresh()
}

export async function deleteProduct(id: string) {
  await requireAdmin()
  store.deleteProduct(id)
  redirect('/admin')
}

export async function deleteMessage(id: number) {
  await requireAdmin()
  store.deleteMessage(id)
  refresh()
}

export async function deleteSamples() {
  await requireAdmin()
  store.deleteSamples()
  refresh()
}
