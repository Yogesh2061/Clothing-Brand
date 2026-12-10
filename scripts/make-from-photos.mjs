// Builds the shop's garment images from the photos in assets-src/products/<id>-front and <id>-back.
//   npm run garments [id ...]
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { fromPhotos } from './garments/photo.mjs'

const IN = 'assets-src/products'
const OUT = 'public/garments'

// Where each piece sits on the 1000 x 1200 board: `top` is how far below the rail it starts.
const tops = { top: 92, w: 860, h: 816 }
const trousers = { top: 96, w: 600, h: 1036 }
const fits = {
  'zip-jacket': tops,
  'boxy-tee': { top: 150, w: 800, h: 780 },
  'straight-jean': trousers,
  'pullover-hoodie': { top: 104, w: 860, h: 820 },
  'cargo-pant': trousers,
  'track-top': tops,
}

const files = await readdir(IN)
const photo = (id, side) => {
  const name = files.find((f) => f.startsWith(`${id}-${side}.`))
  if (!name) throw new Error(`Missing ${IN}/${id}-${side}`)
  return readFile(`${IN}/${name}`)
}

const only = process.argv.slice(2)
for (const [id, fit] of Object.entries(fits)) {
  if (only.length && !only.includes(id)) continue
  const r = await fromPhotos({ front: await photo(id, 'front'), back: await photo(id, 'back'), fit })
  await writeFile(`${OUT}/${id}-front.webp`, r.front)
  await writeFile(`${OUT}/${id}-front-n.webp`, r.frontNormal)
  await writeFile(`${OUT}/${id}-back.webp`, r.back)
  await writeFile(`${OUT}/${id}-back-n.webp`, r.backNormal)
  await writeFile(`${OUT}/${id}-shape.png`, r.shape)
  console.log('built', id)
}
