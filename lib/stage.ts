import { create } from 'zustand'

type StageState = {
  /** Counts presses of the turn button. */
  turns: number
  /** The zoom the stage is heading for. Change it with zoomTo, which also moves the camera. */
  zoom: number
  /** The visitor has turned or zoomed something, so the hint can go. */
  handled: boolean
  /** The record player's motor is running. */
  playing: boolean
  sizes: Record<string, string>
  turn: () => void
  pickSize: (id: string, size: string) => void
}

export const MAX_ZOOM = 3

export const wrap = (n: number, count: number) => ((n % count) + count) % count

export const useStage = create<StageState>((set) => ({
  turns: 0,
  zoom: 1,
  handled: false,
  playing: false,
  sizes: {},
  turn: () => set((s) => ({ turns: s.turns + 1, handled: true })),
  pickSize: (id, size) => set((s) => ({ sizes: { ...s.sizes, [id]: size } })),
}))
