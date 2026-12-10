import { MAX_ZOOM, useStage } from '@/lib/stage'
import { rig } from './rig'

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Sets how far the view is moved, never past the edge of the piece. */
export function panTo(x: number, y: number) {
  const room = rig.zoomGoal - 1
  rig.panGoalX = clamp(x, -rig.frame.w * room, rig.frame.w * room)
  rig.panGoalY = clamp(y, -rig.frame.h * room, rig.frame.h * room)
}

/** Zooms, keeping the point at (x, y) still. Without a point, it zooms on what is already in the middle. */
export function zoomTo(goal: number, x = rig.frame.x, y = rig.frame.y) {
  const from = rig.zoomGoal
  let to = clamp(goal, 1, MAX_ZOOM)
  // Nearly out counts as out, so a phone's swipe goes back to scrolling the page.
  if (to < from && to < 1.1) to = 1
  rig.zoomGoal = to
  rig.wake()
  const k = to / from
  const dx = x - rig.frame.x
  const dy = y - rig.frame.y
  panTo(dx - (dx - rig.panGoalX) * k, dy - (dy - rig.panGoalY) * k)
  if (useStage.getState().zoom !== to) useStage.setState({ zoom: to })
}

export const zoomBy = (factor: number, x?: number, y?: number) => zoomTo(rig.zoomGoal * factor, x, y)
