export type Kind = 'clothing' | 'sneakers'

export type Product = {
  id: string
  kind: Kind
  name: string
  /** One word for tight spaces. */
  short: string
  /** Price in the smallest currency unit. */
  price: number
  line: string
  sizes: string[]
  details: [label: string, value: string][]
  front: string
  back: string
  /** Trousers hang from clips instead of shoulders. */
  clips?: boolean
  /** Colourway inside the sneaker model. */
  variant?: string
}

const tops = ['XS', 'S', 'M', 'L', 'XL']
const waists = ['28', '30', '32', '34', '36']
const feet = ['7', '8', '9', '10', '11']

const garment = (id: string, p: Omit<Product, 'id' | 'kind' | 'front' | 'back'>): Product => ({
  id, kind: 'clothing', front: `/garments/${id}-front.webp`, back: `/garments/${id}-back.webp`, ...p,
})
const sneaker = (id: string, variant: string, colour: string, line: string): Product => ({
  id, kind: 'sneakers', variant, name: `Bar Runner ${colour}`, short: colour, price: 11800, line, sizes: feet,
  front: `/sneakers/${variant}-side.webp`, back: `/sneakers/${variant}-turn.webp`,
  details: [
    ['Upper', 'One-piece knit'],
    ['Sole', 'Thick white foam'],
    ['Fit', 'True to size, US men’s'],
  ],
})

export const products: Product[] = [
  garment('zip-jacket', {
    name: 'Utility Zip Jacket', short: 'Jacket', price: 24800, sizes: tops,
    line: 'Washed black canvas with a full steel zip, two flap pockets and the hanger printed across the back.',
    details: [['Fabric', '14 oz cotton canvas'], ['Fit', 'Boxy, ends at the hip'], ['Care', 'Wash cold, hang dry']],
  }),
  garment('boxy-tee', {
    name: 'Heavy Boxy Tee', short: 'Tee', price: 5800, sizes: tops,
    line: 'Thick bone jersey that keeps its shape, with a cracked oxblood print front and back.',
    details: [['Fabric', '9 oz cotton jersey'], ['Fit', 'Boxy, dropped shoulder'], ['Care', 'Wash cold, inside out']],
  }),
  garment('straight-jean', {
    name: 'Straight Leg Jean', short: 'Jean', price: 13800, sizes: waists, clips: true,
    line: 'Heavy indigo denim cut straight from hip to hem, faded through the thigh.',
    details: [['Fabric', '14 oz cotton denim'], ['Fit', 'Mid rise, straight leg'], ['Care', 'Wash rarely, inside out']],
  }),
  garment('pullover-hoodie', {
    name: 'Pullover Hoodie', short: 'Hoodie', price: 11800, sizes: tops,
    line: 'Grey loopback fleece with a lined hood and the hanger printed large on the back.',
    details: [['Fabric', '16 oz cotton fleece'], ['Fit', 'Roomy, ribbed cuffs'], ['Care', 'Wash cold, inside out']],
  }),
  garment('cargo-pant', {
    name: 'Pocket Cargo Pant', short: 'Cargo', price: 14800, sizes: waists, clips: true,
    line: 'Olive canvas with deep snap pockets on both thighs and a seam across the knee.',
    details: [['Fabric', '12 oz cotton canvas'], ['Fit', 'Mid rise, straight leg'], ['Care', 'Wash cold, hang dry']],
  }),
  garment('track-top', {
    name: 'Striped Track Top', short: 'Track top', price: 12800, sizes: tops,
    line: 'Deep green with two bone stripes down each sleeve and a steel zip to the chin.',
    details: [['Fabric', 'Brushed cotton blend'], ['Fit', 'Regular, ribbed hem'], ['Care', 'Wash cold, hang dry']],
  }),
  sneaker('bar-runner-cobalt', 'midnight', 'Cobalt', 'Bright blue knit with two navy bars, black laces and a thick white sole.'),
  sneaker('bar-runner-blush', 'beach', 'Blush', 'Dusty pink knit with two rose bars, black laces and a thick white sole.'),
  sneaker('bar-runner-black', 'street', 'Black', 'Black knit with two coral bars, a grey heel loop and a thick white sole.'),
]

export const clothing = products.filter((p) => p.kind === 'clothing')
export const sneakers = products.filter((p) => p.kind === 'sneakers')
export const productById = (id: string) => products.find((p) => p.id === id)
export const hrefOf = (p: Product) => `/product/${p.id}`
