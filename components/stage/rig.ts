/** Per-frame numbers the 3D parts share. Plain object, so changing it never re-renders React. */
export const RAIL_Y = 1.62
export const SPACING = 3.25

export const rig = {
  /** Where the rail is, and the slot it is heading for. Counts past the ends so it always runs the short way. */
  offset: 0,
  speed: 0,
  slot: 0,
  /** Rotation of the piece on show. */
  yaw: 0,
  yawSpeed: 0,
  yawGoal: 0 as number | null,
  dragging: false,
  /** Asks for a frame. The stage only draws while something is moving. */
  wake: () => {},
  /** The shadows need drawing again. */
  reshade: true,
  /** How close the view is, and the zoom it is easing towards. */
  zoom: 1,
  zoomGoal: 1,
  /** How far the zoomed view has been moved, in screen halves (-1 to 1 spans the canvas). */
  panX: 0,
  panY: 0,
  panGoalX: 0,
  panGoalY: 0,
  /** Where the piece sits on screen, and half its size, before zooming. Same units. */
  frame: { x: 0, y: 0, w: 1, h: 1 },
}
