import type { LatLong } from "./types";

export const VEHICLE = { id: "ZS-47", file: "ZS-47.csv" } as const;

export const SPEED_THRESHOLD_KMH = 50;
export const EARTH_RADIUS_M = 6_371_000;

export const MAX_PLAUSIBLE_SPEED_KMH = 150;
export const SPIKE_DETOUR_RATIO = 3.0;
export const SPIKE_MIN_OFFSET_M = 50;

export const MAP_FALLBACK_CENTER: LatLong = { lat: 13.6844, long: 100.7437 };
export const MAP_DEFAULT_ZOOM = 15;

export const TRIP_COLOR = "#3b82f6";
export const SPEEDING_COLOR = "#ef4444";
