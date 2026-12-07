/**
 * Wraps a task so overlapping calls share one run. `task` is called synchronously.
 * A call made while a run is in flight gets that same promise back. The returned
 * promise never rejects: errors, synchronous ones included, go to `onError`, and a
 * failed run never stops later ones.
 * @param {() => unknown} task
 * @param {{onError?: (error: unknown) => void}} [options]
 * @returns {() => Promise<void>}
 */
export function createRefresher(task, { onError = console.error } = {}) {
  /** @type {Promise<void> | null} */
  let running = null;
  return () => {
    // `running` is cleared outside the IIFE so the reset stays asynchronous even when
    // `task` throws synchronously.
    running ??= (async () => {
      try {
        await task();
      } catch (error) {
        onError(error);
      }
    })().finally(() => {
      running = null;
    });
    return running;
  };
}

/**
 * Whether data fetched at `updatedAt` is stale as of `now`: older than (or exactly)
 * `maxAgeMs`, or missing entirely, which counts as never fetched.
 * @param {Date | null} updatedAt
 * @param {number} now
 * @param {number} maxAgeMs
 * @returns {boolean}
 */
export function isStale(updatedAt, now, maxAgeMs) {
  if (updatedAt === null) return true;
  return now - updatedAt.getTime() >= maxAgeMs;
}
