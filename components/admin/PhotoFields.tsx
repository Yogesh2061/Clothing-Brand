'use client'
import { useEffect, useRef, useState } from 'react'
import { types, type ProductType } from '@/data/catalog'

export type Photos = { id: string; front: string; back: string; sample?: boolean }
type Side = 'front' | 'back'
const sides: Side[] = ['front', 'back']

type Props = { type: ProductType; photos: Photos | null; onPhotos: (p: Photos | null) => void; onBusy: (busy: boolean) => void }

/** Two photos in, cut out and shown the way the shop will show them. */
export function PhotoFields({ type, photos, onPhotos, onBusy }: Props) {
  const [files, setFiles] = useState<Partial<Record<Side, File>>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [back, setBack] = useState(false)
  const [over, setOver] = useState<Side>()
  const made = useRef(type)
  const run = useRef(0)
  const previews = usePreviews(files)
  const shoes = types[type].kind === 'sneakers'
  const label = shoes ? { front: 'One side', back: 'Other side' } : { front: 'Front', back: 'Back' }

  const cut = async (send: Partial<Record<Side, File>>, as: ProductType) => {
    const from = photos && !photos.sample ? photos.id : ''
    if (!from && !(send.front && send.back)) return
    const mine = ++run.current
    setBusy(true)
    onBusy(true)
    setError('')
    const body = new FormData()
    body.set('type', as)
    if (from) body.set('from', from)
    for (const s of sides) if (send[s]) body.set(s, send[s])
    const answer: { id?: string; error?: string; side?: Side } = await fetch('/admin/photos', { method: 'POST', body })
      .then((r) => r.json())
      .catch(() => ({ error: 'The photos didn’t upload. Check your connection and choose them again.' }))
    // Another photo was chosen meanwhile; that run has the last word.
    if (mine !== run.current) return
    setBusy(false)
    onBusy(false)
    if (!answer.id) {
      // The photo at fault is dropped, so nothing is cut again until it has been replaced.
      if (answer.side && send[answer.side]) setFiles({ ...send, [answer.side]: undefined })
      return setError(answer.error ?? 'Something went wrong. Try again.')
    }
    made.current = as
    const at = `/photos/${answer.id}/${types[as].kind === 'sneakers' ? 'tile-' : ''}`
    setFiles({})
    setBack(false)
    onPhotos({ id: answer.id, front: `${at}front.webp`, back: `${at}back.webp` })
  }

  const choose = (side: Side, file?: File) => {
    if (!file) return
    const next = { ...files, [side]: file }
    setFiles(next)
    void cut(next, type)
  }

  // A different kind of piece is fitted differently, so the same photos are cut again.
  useEffect(() => {
    if (made.current === type) return
    if (photos?.sample) {
      if (types[made.current].kind !== types[type].kind) onPhotos(null)
      made.current = type
    } else if (photos || (files.front && files.back)) void cut(files, type)
    else made.current = type
    // Runs for a change of type alone.
  }, [type])

  return (
    <>
      <div className="stage-view" data-kind={types[type].kind} data-busy={busy || undefined}>
        {photos && <img src={back ? photos.back : photos.front} alt={back ? label.back : label.front} />}
        {!photos && !busy && <p>Your cut-out product will appear here.</p>}
        {busy && <p role="status">Cutting out your photos. This takes about 15 seconds.</p>}
        {photos && !busy && <button type="button" onClick={() => setBack(!back)}>Turn it round</button>}
      </div>
      <div className="drops">
        {sides.map((s) => (
          <label
            key={s}
            className="drop"
            data-over={over === s || undefined}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(s)
            }}
            onDragLeave={() => setOver(undefined)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(undefined)
              choose(s, e.dataTransfer.files[0])
            }}
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={`${label[s]} photo`}
              onChange={(e) => {
                choose(s, e.target.files?.[0])
                e.target.value = ''
              }}
            />
            {previews[s] ? <img src={previews[s]} alt="" /> : null}
            <strong>{label[s]}</strong>
            <span>{photos || files[s] ? 'Change photo' : 'Choose or drop a photo'}</span>
          </label>
        ))}
      </div>
      <p role="alert" className="wrong">{error}</p>
      <div className="tips">
        <p>Photos that cut out cleanly:</p>
        <ul>
          <li>{shoes ? 'One shoe, straight from each side, both pictures pointing their own way' : 'Straight from the front and straight from the back'}</li>
          <li>Plain background, clearly lighter or darker than the piece</li>
          <li>Even light, no hard shadows</li>
          <li>Empty space all the way round</li>
        </ul>
      </div>
    </>
  )
}

/** Thumbnails of files not yet cut out. */
function usePreviews(files: Partial<Record<Side, File>>) {
  const [urls, setUrls] = useState<Partial<Record<Side, string>>>({})
  useEffect(() => {
    const made: Partial<Record<Side, string>> = {}
    for (const s of sides) if (files[s]) made[s] = URL.createObjectURL(files[s])
    setUrls(made)
    return () => Object.values(made).forEach((u) => URL.revokeObjectURL(u))
  }, [files])
  return urls
}
