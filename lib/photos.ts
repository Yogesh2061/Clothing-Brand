import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { photosInUse, storage } from './store'

export const photosDir = join(/* turbopackIgnore: true */ storage, 'photos')
export const isPhotoSet = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)

export async function photosExist(id: string) {
  return isPhotoSet(id) && (await stat(join(/* turbopackIgnore: true */ photosDir, id, 'shape.png')).catch(() => null)) !== null
}

type Upload = { type: string; front?: Uint8Array; back?: Uint8Array; from?: string }

type Made = { id: string } | { error: string; side?: 'front' | 'back' }

// One at a time: each takes a whole processor for some seconds.
let line: Promise<unknown> = Promise.resolve()

/** Turns a front and a back photo into everything the shop shows. A side left out is taken from the set `from`. */
export function cutOut(up: Upload): Promise<Made> {
  const turn = line.then(() => make(up))
  line = turn.catch(() => {})
  return turn
}

async function make({ type, front, back, from }: Upload): Promise<Made> {
  await sweep()
  const id = randomUUID()
  const dir = join(/* turbopackIgnore: true */ photosDir, id)
  await mkdir(dir, { recursive: true })
  try {
    for (const [side, data] of [['front', front], ['back', back]] as const) {
      const to = join(/* turbopackIgnore: true */ dir, `original-${side}`)
      if (data) await writeFile(to, data)
      else if (from && (await photosExist(from))) await copyFile(join(/* turbopackIgnore: true */ photosDir, from, `original-${side}`), to)
      else {
        await rm(dir, { recursive: true, force: true })
        return { error: 'Add a front and a back photo.' }
      }
    }
    const script = join(/* turbopackIgnore: true */ process.cwd(), 'scripts', 'garments', 'cut-out.mjs')
    const said = await new Promise<Extract<Made, { error: string }> | null>((done, fail) =>
      execFile(process.execPath, [script, dir, type], { timeout: 120_000, windowsHide: true }, (e, out) => {
        if (!e) done(null)
        else if (e.code === 2) done(JSON.parse(out))
        else fail(e)
      }),
    )
    if (said === null) return { id }
    await rm(dir, { recursive: true, force: true })
    return said
  } catch (e) {
    console.error('Cutting out photos failed', e)
    await rm(dir, { recursive: true, force: true })
    return { error: 'Something went wrong with those photos. Try again, or try different ones.' }
  }
}

/** Deletes photos no product uses, once they are too old to be part of a form still being filled in. */
async function sweep() {
  const used = photosInUse()
  for (const id of await readdir(photosDir).catch(() => [] as string[])) {
    if (used.has(id) || !isPhotoSet(id)) continue
    const dir = join(/* turbopackIgnore: true */ photosDir, id)
    const s = await stat(dir).catch(() => null)
    if (s && Date.now() - s.mtimeMs > 24 * 3600_000) await rm(dir, { recursive: true, force: true })
  }
}
