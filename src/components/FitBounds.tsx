import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { LatLong } from "../lib";

export function FitBounds({ points }: { points: LatLong[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length < 2) return;
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.long]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 17 });
  }, [map, points]);
  return null;
}
