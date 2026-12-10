// Builds the sample products' images from the photos in assets-src/products/<id>-front and <id>-back.
//   npm run garments [id ...]
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { fits } from './garments/fits.mjs'
import { fromPhotos } from './garments/photo.mjs'

const IN = 'assets-src/products'
const OUT = 'public/garments'

const sorts = {
  'zip-jacket': 'jacket', 'boxy-tee': 'tee', 'straight-jean': 'trousers',
  'pullover-hoodie': 'hoodie', 'cargo-pant': 'trousers', 'track-top': 'jacket',
}

const files = await readdir(IN)
const photo = (id, side) => {
  const name = files.find((f) => f.startsWith(`${id}-${side}.`))
  if (!name) throw new Error(`Missing ${IN}/${id}-${side}`)
  return readFile(`${IN}/${name}`)
}

const only = process.argv.slice(2)
for (const [id, sort] of Object.entries(sorts)) {
  if (only.length && !only.includes(id)) continue
  const r = await fromPhotos({ front: await photo(id, 'front'), back: await photo(id, 'back'), fit: fits[sort] })
  await writeFile(`${OUT}/${id}-front.webp`, r.front)
  await writeFile(`${OUT}/${id}-front-n.webp`, r.frontNormal)
  await writeFile(`${OUT}/${id}-back.webp`, r.back)
  await writeFile(`${OUT}/${id}-back-n.webp`, r.backNormal)
  await writeFile(`${OUT}/${id}-shape.png`, r.shape)
  console.log('built', id)
}
