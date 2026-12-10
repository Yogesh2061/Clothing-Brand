import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { productById } from '@/data/catalog'

export type BagLine = { id: string; size: string; qty: number }
export const MAX_QTY = 10

export function addLine(lines: BagLine[], id: string, size: string): BagLine[] {
  const hit = lines.find((l) => l.id === id && l.size === size)
  if (!hit) return [...lines, { id, size, qty: 1 }]
  return lines.map((l) => (l === hit ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l))
}
export const countOf = (lines: BagLine[]) => lines.reduce((n, l) => n + l.qty, 0)
export const totalOf = (lines: BagLine[]) => lines.reduce((n, l) => n + l.qty * (productById(l.id)?.price ?? 0), 0)

type Bag = {
  lines: BagLine[]
  open: boolean
  setOpen: (open: boolean) => void
  add: (id: string, size: string) => void
  setQty: (id: string, size: string, qty: number) => void
}
export const useBag = create<Bag>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      setOpen: (open) => set({ open }),
      add: (id, size) => set((s) => ({ lines: addLine(s.lines, id, size) })),
      setQty: (id, size, qty) =>
        set((s) => ({
          lines: s.lines
            .map((l) => (l.id === id && l.size === size ? { ...l, qty: Math.min(MAX_QTY, qty) } : l))
            .filter((l) => l.qty > 0),
        })),
    }),
    { name: 'afterhours-bag', skipHydration: true, partialize: (s) => ({ lines: s.lines }) },
  ),
)
