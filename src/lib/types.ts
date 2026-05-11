export type LatLong = { lat: number; long: number };

export type RawPoint = LatLong & { timestamp: Date };

export type Point = RawPoint & {
  index: number;
  distanceM: number;
  dtSec: number;
  speedKmh: number;
  isSpeeding: boolean;
};

export type Trip = { key: string; points: Point[]; events: Point[][] };
