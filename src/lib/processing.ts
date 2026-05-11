import { SPEED_THRESHOLD_KMH } from "./constants";
import { hourKey } from "./datetime";
import { groupBy, mapWithPrev as mapWithPrevious } from "./fp";
import { haversineMeters } from "./geo";
import type { Point, RawPoint } from "./types";

export const processPoints = (raw: RawPoint[]): Point[] =>
  mapWithPrevious(raw, (cur, prev, i) => {
    const dtSec = prev
      ? (cur.timestamp.getTime() - prev.timestamp.getTime()) / 1000
      : 0;
    const distanceM = prev ? haversineMeters(prev, cur) : 0;
    const speedKmh = dtSec > 0 ? (distanceM / dtSec) * 3.6 : 0;

    return {
      ...cur,
      index: i,
      distanceM,
      dtSec,
      speedKmh,
      isSpeeding: speedKmh > SPEED_THRESHOLD_KMH,
    };
  });

export const speedingSegments = (points: Point[]): Point[][] => {
  const { segments, current } = points.reduce<{
    segments: Point[][];
    current: Point[] | null;
  }>(
    (acc, p, i) => {
      if (p.isSpeeding) {
        const base = acc.current ?? (i > 0 ? [points[i - 1]] : []);
        return { segments: acc.segments, current: [...base, p] };
      }

      return acc.current
        ? { segments: [...acc.segments, acc.current], current: null }
        : acc;
    },
    { segments: [], current: null },
  );

  return current ? [...segments, current] : segments;
};

export const bucketByHour = (
  points: Point[],
): { key: string; points: Point[] }[] => {
  if (points.length === 0) return [];

  const buckets = groupBy(points, (p) => hourKey(p.timestamp));
  const sortedKeys = [...buckets.keys()].toSorted();

  return mapWithPrevious(sortedKeys, (key, prevKey) => {
    const own = buckets.get(key)!;
    if (!prevKey) return { key, points: own };

    const prevPts = buckets.get(prevKey)!;
    return { key, points: [prevPts[prevPts.length - 1], ...own] };
  });
};
