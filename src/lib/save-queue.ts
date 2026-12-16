/** Runs a save and resolves to whether it worked. */
export type SaveTask = () => Promise<boolean>;

/**
 * Make a queue that runs saves one at a time, in the order they were asked
 * for, so each save starts from what the one before it stored.
 *
 * @param onError - Called when a save throws instead of resolving.
 * @returns A function that queues a save and resolves to its result, or to
 *   false if it threw.
 */
export function createSaveQueue(
  onError: () => void,
): (task: SaveTask) => Promise<boolean> {
  let last: Promise<boolean> = Promise.resolve(true);
  return (task) => {
    last = last.then(task).catch(() => {
      onError();
      return false;
    });
    return last;
  };
}
