import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isPhotoSet, photosDir } from '@/lib/photos'

// The uploaded originals share this folder and are not in this list, so they stay private.
const files = new Set(['front.webp', 'front-n.webp', 'back.webp', 'back-n.webp', 'tile-front.webp', 'tile-back.webp', 'shape.png'])

export async function GET(_: Request, { params }: RouteContext<'/photos/[set]/[file]'>) {
  const { set, file } = await params
  const data = isPhotoSet(set) && files.has(file) ? await readFile(join(/* turbopackIgnore: true */ photosDir, set, file)).catch(() => null) : null
  if (!data) return new Response('Not found', { status: 404 })
  // New photos always get a new folder name, so these never change.
  return new Response(new Uint8Array(data), {
    headers: { 'content-type': file.endsWith('.png') ? 'image/png' : 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' },
  })
}
