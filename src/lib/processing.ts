import {
  MAX_PLAUSIBLE_SPEED_KMH,
  SPEED_THRESHOLD_KMH,
  SPIKE_DETOUR_RATIO,
  SPIKE_MIN_OFFSET_M,
} from "./constants";
import { hourKey } from "./utils/datetime";
import { groupBy, mapWithPrev as mapWithPrevious } from "./utils/fp";
import { haversineMeters } from "./geo";
import type { Point, RawPoint } from "./types";

const msToKmh = (speedMs: number) => speedMs * 3.6;

const dropSpeedSpikes = (raw: RawPoint[]): RawPoint[] =>
  raw.reduce<RawPoint[]>((kept, cur) => {
    const prev = kept[kept.length - 1];
    if (!prev) return [cur];

    const dtSec = (cur.timestamp.getTime() - prev.timestamp.getTime()) / 1000;
    if (dtSec <= 0) return [...kept, cur];

    const speedMs = haversineMeters(prev, cur) / dtSec;
    const speedKmh = msToKmh(speedMs);

    return speedKmh > MAX_PLAUSIBLE_SPEED_KMH ? kept : [...kept, cur];
  }, []);

const dropDetourSpikes = (raw: RawPoint[]): RawPoint[] => {
  if (raw.length < 3) return raw;

  return raw.reduce<RawPoint[]>((kept, cur, i) => {
    if (i === 0 || i === raw.length - 1) return [...kept, cur];

    const prev = kept[kept.length - 1];
    const next = raw[i + 1];
    const detour = haversineMeters(prev, cur) + haversineMeters(cur, next);
    const direct = haversineMeters(prev, next);

    const isSpike =
      detour - direct > SPIKE_MIN_OFFSET_M &&
      detour > direct * SPIKE_DETOUR_RATIO;

    return isSpike ? kept : [...kept, cur];
  }, []);
};

export const processPoints = (raw: RawPoint[]): Point[] => {
  const clean = dropDetourSpikes(dropSpeedSpikes(raw));

  return mapWithPrevious(clean, (cur, prev, i) => {
    const dtSec = prev
      ? (cur.timestamp.getTime() - prev.timestamp.getTime()) / 1000
      : 0;
    const distanceM = prev ? haversineMeters(prev, cur) : 0;
    const speedMs = dtSec > 0 ? distanceM / dtSec : 0;
    const speedKmh = msToKmh(speedMs);

    return {
      ...cur,
      index: i,
      distanceM,
      dtSec,
      speedKmh,
      isSpeeding: speedKmh > SPEED_THRESHOLD_KMH,
    };
  });
};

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
