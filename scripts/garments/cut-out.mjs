// Run by the admin in its own process, so cutting out photos never slows the shop down:
//   node scripts/garments/cut-out.mjs <folder> <type>
// Reads original-front and original-back from the folder and writes everything the shop shows beside them.
// A problem with a photo is printed as { side, error }, the error being a sentence for whoever uploaded it, with exit code 2.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { fits } from './fits.mjs'
import { fromPhotos } from './photo.mjs'

const [dir, type] = process.argv.slice(2)
const fit = fits[type]
if (!dir || !fit) throw new Error('Needs a folder and a type')

const names = type === 'sneakers' ? { front: 'first side', back: 'other side' } : { front: 'front', back: 'back' }
const fail = (side, text) => {
  console.log(JSON.stringify({ side, error: `The ${names[side]} photo: ${text}` }))
  process.exit(2)
}

const photos = {}
for (const side of ['front', 'back']) {
  photos[side] = await readFile(join(dir, `original-${side}`))
  const meta = await sharp(photos[side]).metadata().catch(() => null)
  if (!meta || !['jpeg', 'png', 'webp'].includes(meta.format)) fail(side, 'that file can’t be read. Use a JPG, PNG or WebP picture.')
  if (Math.min(meta.width, meta.height) < 500) fail(side, 'it’s too small. Use one at least 500 pixels on its shortest side.')
}

let made
try {
  made = await fromPhotos({ ...photos, fit })
} catch (e) {
  if (/touches the edge/.test(e.message)) fail(e.side, 'the piece touches the edge of the picture. Leave some empty background all the way round it.')
  if (/No garment/.test(e.message)) fail(e.side, 'the piece couldn’t be told apart from its background. Use a plain background in a clearly different colour.')
  throw e
}

const save = (name, data) => writeFile(join(dir, name), data)
await save('front.webp', made.front)
await save('front-n.webp', made.frontNormal)
await save('back.webp', made.back)
await save('back-n.webp', made.backNormal)
await save('shape.png', made.shape)
// Sneakers fill little of the tall board, so tiles get a picture cropped to the shoe.
if (type === 'sneakers')
  for (const side of ['front', 'back']) {
    const cropped = await sharp(made[side]).trim({ threshold: 2 }).toBuffer()
    await save(`tile-${side}.webp`, await sharp(cropped).resize(1200, 860, { fit: 'contain', background: '#0000' }).webp({ quality: 86 }).toBuffer())
  }
