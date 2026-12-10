// Where each sort of piece sits on the 1000 x 1200 board: `top` is how far below the rail it starts.
// Sneakers stand instead, with their soles at `bottom`. The keys match the product types in data/catalog.ts.
export const fits = {
  jacket: { top: 92, w: 860, h: 816 },
  tee: { top: 150, w: 800, h: 780 },
  hoodie: { top: 104, w: 860, h: 820 },
  trousers: { top: 96, w: 600, h: 1036 },
  shorts: { top: 96, w: 640, h: 640 },
  sneakers: { bottom: 900, w: 920, h: 700 },
}
