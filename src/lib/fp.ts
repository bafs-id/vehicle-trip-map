export const mapWithPrev = <T, U>(
  arr: readonly T[],
  fn: (cur: T, prev: T | undefined, i: number) => U,
): U[] => arr.map((cur, i) => fn(cur, i === 0 ? undefined : arr[i - 1], i));

export const groupBy = <T, K>(
  arr: readonly T[],
  key: (item: T) => K,
): Map<K, T[]> =>
  arr.reduce((m, item) => {
    const k = key(item);
    const list = m.get(k);

    if (list) list.push(item);
    else m.set(k, [item]);

    return m;
  }, new Map<K, T[]>());
