/**
 * Groups items by key. Groups appear in the order their first item appears.
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string} keyFn
 * @returns {Array<{name: string, items: T[]}>}
 */
export function groupBy(items, keyFn) {
  /** @type {Map<string, T[]>} */
  const groups = new Map();
  for (const item of items) {
    const key = keyFn(item);
    const list = groups.get(key);
    if (list) list.push(item);
    else groups.set(key, [item]);
  }
  return Array.from(groups, ([name, groupItems]) => ({ name, items: groupItems }));
}
