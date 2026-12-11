'use client'
import { useTransition } from 'react'
import { deleteMessage } from '@/app/admin/actions'

export function DeleteMessage({ id, name }: { id: number; name: string }) {
  const [busy, start] = useTransition()
  return (
    <button className="quiet" disabled={busy} onClick={() => confirm(`Delete the message from ${name}? This can’t be undone.`) && start(() => deleteMessage(id))}>
      {busy ? 'Deleting' : 'Delete'}
    </button>
  )
}
