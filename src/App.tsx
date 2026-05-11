import { useEffect, useMemo, useState } from "react";
import "leaflet/dist/leaflet.css";
import "./App.css";
import { MapView } from "./components/MapView";
import { Sidebar } from "./components/Sidebar";
import {
  bucketByHour,
  parseCsv,
  processPoints,
  speedingSegments,
  VEHICLE,
  type Point,
  type Trip,
} from "./lib";

type Status =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; points: Point[] };

export function App() {
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [selectedTripKey, setSelectedTripKey] = useState<string | null>(null);
  const [expandedTrips, setExpandedTrips] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(
          `${import.meta.env.BASE_URL}vehicle_logs/${VEHICLE.file}`,
        );
        if (!r.ok) throw new Error(`Fetch failed: ${r.status}`);
        const text = await r.text();
        if (cancelled) return;
        setStatus({
          kind: "ready",
          points: processPoints(parseCsv(text)),
        });
      } catch (err) {
        if (cancelled) return;
        setStatus({
          kind: "error",
          message: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const points = useMemo<Point[]>(
    () => (status.kind === "ready" ? status.points : []),
    [status],
  );

  const trips = useMemo<Trip[]>(
    () =>
      bucketByHour(points).map((t) => ({
        ...t,
        events: speedingSegments(t.points),
      })),
    [points],
  );

  // Default to the most recent trip when nothing valid is selected.
  const effectiveTripKey =
    selectedTripKey && trips.some((t) => t.key === selectedTripKey)
      ? selectedTripKey
      : (trips[trips.length - 1]?.key ?? null);
  const selectedTrip =
    trips.find((t) => t.key === effectiveTripKey) ?? null;
  const tripPoints = selectedTrip?.points ?? [];
  const segments = selectedTrip?.events ?? [];

  const toggleExpand = (key: string) =>
    setExpandedTrips((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <div className="app">
      <Sidebar
        loading={status.kind === "loading"}
        error={status.kind === "error" ? status.message : null}
        pointsCount={points.length}
        trips={trips}
        selectedTripKey={effectiveTripKey}
        expandedTrips={expandedTrips}
        onSelectTrip={setSelectedTripKey}
        onToggleExpand={toggleExpand}
      />
      <MapView tripPoints={tripPoints} segments={segments} />
    </div>
  );
}
