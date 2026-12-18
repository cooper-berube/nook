/** How far down, as a share of its height, a sheet must be dragged to close. */
export const DISMISS_FRACTION = 0.25;

/** Release speed (px/ms, downward) that closes a sheet however far it moved. */
export const FLICK_VELOCITY = 0.5;

/** Upward release speed (px/ms) that keeps a sheet open however far it moved. */
export const RETURN_VELOCITY = 0.2;

/** One finger position during a drag. */
export interface DragSample {
  y: number;
  /** Event timestamp in ms. */
  t: number;
}

/** Only samples this recent count toward the release speed. */
const VELOCITY_WINDOW_MS = 100;

/**
 * Work out how fast the finger was moving when it let go.
 *
 * @param samples - Finger positions in time order.
 * @returns Speed in px/ms, positive downward; 0 with too few samples.
 */
export function releaseVelocity(samples: readonly DragSample[]): number {
  const last = samples.at(-1);
  if (!last) return 0;
  const recent = samples.filter((s) => last.t - s.t <= VELOCITY_WINDOW_MS);
  const first = recent[0];
  const dt = last.t - first.t;
  return dt > 0 ? (last.y - first.y) / dt : 0;
}

/**
 * Decide whether a released drag closes the sheet, the way iOS does: a
 * quick flick down closes it, a flick back up keeps it, and otherwise it
 * closes only if dragged far enough.
 *
 * @param offset - How far the sheet was dragged down, in px.
 * @param height - The sheet's height, in px.
 * @param velocity - Release speed in px/ms, positive downward.
 * @returns True if the sheet should close.
 */
export function shouldDismiss(
  offset: number,
  height: number,
  velocity: number,
): boolean {
  if (offset <= 0) return false;
  if (velocity >= FLICK_VELOCITY) return true;
  if (velocity <= -RETURN_VELOCITY) return false;
  return offset >= height * DISMISS_FRACTION;
}
