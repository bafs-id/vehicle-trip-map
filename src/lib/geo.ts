import { EARTH_RADIUS_M } from "./constants";
import type { LatLong } from "./types";

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineMeters(a: LatLong, b: LatLong): number {
  const dLat = toRad(b.lat - a.lat);
  const dLong = toRad(b.long - a.long);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLong / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}
