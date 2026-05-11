import Papa from "papaparse";

// ─── Types ──────────────────────────────────────────────────────────────────

export type LatLng = { lat: number; lng: number };
export type RawPoint = LatLng & { timestamp: Date };
export type Point = RawPoint & {
  index: number;
  distanceM: number;
  dtSec: number;
  speedKmh: number;
  isOutlier: boolean;
  isSpeeding: boolean;
};

export type Trip = { key: string; points: Point[]; events: Point[][] };

// ─── Constants ──────────────────────────────────────────────────────────────

export const VEHICLE = { id: "ZS-47", file: "ZS-47.csv" } as const;

export const SPEED_THRESHOLD_KMH = 50;
export const SPIKE_SPEED_KMH = 150;
export const SPIKE_MIN_LEG_M = 80;
export const SPIKE_RETURN_RATIO = 0.3;
export const OUTLIER_SPEED_KMH = 250;
export const MAX_SPIKE_PASSES = 3;
export const EARTH_RADIUS_M = 6_371_000;

export const MAP_FALLBACK_CENTER: LatLng = { lat: 13.6844, lng: 100.7437 };
export const MAP_DEFAULT_ZOOM = 15;

export const TRIP_COLOR = "#3b82f6";
export const SPEEDING_COLOR = "#ef4444";

// ─── Geo ────────────────────────────────────────────────────────────────────

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

// ─── Datetime ───────────────────────────────────────────────────────────────

const TIMESTAMP_RE =
  /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d+))?\s*([+-]\d{2}:?\d{2}|Z)?$/;

// CSV uses ".NNNNNNN" sub-second precision plus a "+07:00" offset (e.g.
// "2026-04-22 07:00:00.0412456 +07:00") that Date can't parse natively.
export function parseTimestamp(raw: string | undefined): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const m = trimmed.match(TIMESTAMP_RE);
  if (!m) {
    const fallback = new Date(trimmed);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  const [, date, time, frac, tz] = m;
  const ms = frac ? frac.slice(0, 3).padEnd(3, "0") : "000";
  const offset = tz
    ? tz === "Z"
      ? "Z"
      : tz.replace(/^([+-]\d{2})(\d{2})$/, "$1:$2")
    : "Z";
  const d = new Date(`${date}T${time}.${ms}${offset}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function hourKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = String(d.getHours()).padStart(2, "0");
  return `${y}-${m}-${day}T${h}`;
}

export function formatTime(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  const s = String(d.getSeconds()).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

// Render a bucket key like "2026-04-22T07" as "07:00 · Apr 22".
export function tripLabel(key: string): string {
  const [date, hour] = key.split("T");
  const d = new Date(`${date}T${hour}:00:00`);
  const month = d.toLocaleString(undefined, { month: "short" });
  return `${hour}:00 · ${month} ${d.getDate()}`;
}

// ─── CSV ────────────────────────────────────────────────────────────────────

type Row = { Latitude: string; Longitude: string; CreatedDate: string };

export function parseCsv(text: string): RawPoint[] {
  const parsed = Papa.parse<Row>(text, { header: true, skipEmptyLines: true });
  if (parsed.errors.length > 0) {
    throw new Error(`CSV parse error: ${parsed.errors[0].message}`);
  }
  const points: RawPoint[] = [];
  for (const row of parsed.data) {
    const lat = Number(row.Latitude);
    const lng = Number(row.Longitude);
    const timestamp = parseTimestamp(row.CreatedDate);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !timestamp) continue;
    points.push({ lat, lng, timestamp });
  }
  points.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  return points;
}

// ─── Processing ─────────────────────────────────────────────────────────────

function computeKinematics(raw: RawPoint[]): Point[] {
  if (raw.length === 0) return [];
  const out: Point[] = new Array(raw.length);
  out[0] = {
    ...raw[0],
    index: 0,
    distanceM: 0,
    dtSec: 0,
    speedKmh: 0,
    isOutlier: false,
    isSpeeding: false,
  };
  for (let i = 1; i < raw.length; i++) {
    const prev = raw[i - 1];
    const cur = raw[i];
    const dtSec = (cur.timestamp.getTime() - prev.timestamp.getTime()) / 1000;
    const distanceM = haversineMeters(prev, cur);
    const speedKmh = dtSec > 0 ? (distanceM / dtSec) * 3.6 : 0;
    out[i] = {
      ...cur,
      index: i,
      distanceM,
      dtSec,
      speedKmh,
      isOutlier: speedKmh > OUTLIER_SPEED_KMH,
      isSpeeding: false,
    };
  }
  return out;
}

function detectSpikeIndices(points: Point[]): Set<number> {
  const spikes = new Set<number>();
  for (let i = 0; i < points.length; i++) {
    if (points[i].speedKmh > SPIKE_SPEED_KMH) spikes.add(i);
  }
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1];
    const b = points[i];
    const c = points[i + 1];
    const ab = haversineMeters(a, b);
    const bc = haversineMeters(b, c);
    if (ab < SPIKE_MIN_LEG_M || bc < SPIKE_MIN_LEG_M) continue;
    const ratio = haversineMeters(a, c) / (ab + bc);
    if (ratio < SPIKE_RETURN_RATIO) spikes.add(i);
  }
  return spikes;
}

// Iterative cleaning: each pass recomputes kinematics on the survivors,
// because adjacent spikes only become detectable after their neighbors drop.
export function processPoints(raw: RawPoint[]): Point[] {
  let current = raw;
  let kin = computeKinematics(current);
  for (let pass = 0; pass < MAX_SPIKE_PASSES; pass++) {
    const spikes = detectSpikeIndices(kin);
    if (spikes.size === 0) break;
    const next = current.filter((_, i) => !spikes.has(i));
    if (next.length < 2) break;
    current = next;
    kin = computeKinematics(current);
  }
  return kin.map((p) => ({
    ...p,
    isSpeeding: !p.isOutlier && p.speedKmh > SPEED_THRESHOLD_KMH,
  }));
}

export function speedingSegments(points: Point[]): Point[][] {
  const segments: Point[][] = [];
  let current: Point[] | null = null;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.isSpeeding && i > 0) {
      if (!current) current = [points[i - 1]];
      current.push(p);
    } else if (current) {
      segments.push(current);
      current = null;
    }
  }
  if (current) segments.push(current);
  return segments;
}

// Bucket points by local clock hour, preserving chronological order. Each
// bucket after the first prepends the previous bucket's last point so
// rendered polylines connect across the hour boundary without a visible gap.
export function bucketByHour(points: Point[]): { key: string; points: Point[] }[] {
  if (points.length === 0) return [];
  const buckets = new Map<string, Point[]>();
  for (const p of points) {
    const key = hourKey(p.timestamp);
    const arr = buckets.get(key);
    if (arr) arr.push(p);
    else buckets.set(key, [p]);
  }
  const ordered = [...buckets.keys()].sort().map((key) => ({
    key,
    points: buckets.get(key)!,
  }));
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1].points;
    ordered[i].points = [prev[prev.length - 1], ...ordered[i].points];
  }
  return ordered;
}
