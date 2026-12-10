export type Kind = 'clothing' | 'sneakers'

type Sort = { label: string; kind: Kind; clips: boolean; sizes: string[] }
const tops = ['XS', 'S', 'M', 'L', 'XL']
const waists = ['28', '30', '32', '34', '36']

/** What a piece can be. Decides how its photos are fitted, whether it hangs or stands, and the sizes it starts with. */
export const types = {
  jacket: { label: 'Jacket or zip top', kind: 'clothing', clips: false, sizes: tops },
  tee: { label: 'T-shirt or shirt', kind: 'clothing', clips: false, sizes: tops },
  hoodie: { label: 'Hoodie or sweater', kind: 'clothing', clips: false, sizes: tops },
  trousers: { label: 'Trousers or jeans', kind: 'clothing', clips: true, sizes: waists },
  shorts: { label: 'Shorts', kind: 'clothing', clips: true, sizes: waists },
  sneakers: { label: 'Sneakers', kind: 'sneakers', clips: false, sizes: ['7', '8', '9', '10', '11'] },
} satisfies Record<string, Sort>

export type ProductType = keyof typeof types

/** The pictures the 3D stage builds a piece from. */
export type Art = { front: string; frontNormal: string; back: string; backNormal: string; shape: string }

export type Product = {
  id: string
  type: ProductType
  kind: Kind
  name: string
  /** One word for tight spaces. */
  short: string
  /** Price in the smallest currency unit. */
  price: number
  line: string
  sizes: string[]
  details: [label: string, value: string][]
  /** Cut-out pictures for tiles. */
  front: string
  back: string
  /** Trousers hang from clips instead of shoulders. */
  clips: boolean
  /** Missing only on the sample sneakers, which have a 3D model instead. */
  art?: Art
  /** Colourway inside the sample sneaker model. */
  variant?: string
}

export const hrefOf = (p: Pick<Product, 'id' | 'kind'>) => `/${p.kind}/${p.id}`
