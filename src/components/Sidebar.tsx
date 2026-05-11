import { formatTime, tripLabel, VEHICLE, type Trip } from "../lib";

type SidebarProps = {
  loading: boolean;
  error: string | null;
  pointsCount: number;
  trips: Trip[];
  selectedTripKey: string | null;
  expandedTrips: Set<string>;
  onSelectTrip: (key: string) => void;
  onToggleExpand: (key: string) => void;
};

export function Sidebar({
  loading,
  error,
  pointsCount,
  trips,
  selectedTripKey,
  expandedTrips,
  onSelectTrip,
  onToggleExpand,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="vehicle-label">Vehicle: {VEHICLE.id}</div>
        {loading && <span className="status">Loading…</span>}
        {error && <span className="status error">{error}</span>}
        {!loading && !error && pointsCount > 0 && (
          <span className="status">
            {pointsCount} points · {trips.length} trips
          </span>
        )}
      </div>
      <ul className="trip-list">
        {trips.map((trip) => (
          <TripListItem
            key={trip.key}
            trip={trip}
            selected={trip.key === selectedTripKey}
            expanded={expandedTrips.has(trip.key)}
            onSelect={onSelectTrip}
            onToggleExpand={onToggleExpand}
          />
        ))}
      </ul>
    </aside>
  );
}

type TripListItemProps = {
  trip: Trip;
  selected: boolean;
  expanded: boolean;
  onSelect: (key: string) => void;
  onToggleExpand: (key: string) => void;
};

function TripListItem({
  trip,
  selected,
  expanded,
  onSelect,
  onToggleExpand,
}: TripListItemProps) {
  const { key, points, events } = trip;
  return (
    <li className={selected ? "selected" : ""}>
      <div className="trip-row" onClick={() => onSelect(key)}>
        <div className="trip-info">
          <div className="trip-label">{tripLabel(key)}</div>
          <div className="trip-meta">
            {points.length} pts
            {events.length > 0 && (
              <span className="speeding">· {events.length} speeding</span>
            )}
          </div>
        </div>
        {events.length > 0 && (
          <button
            type="button"
            className="expand-btn"
            aria-label={expanded ? "Collapse" : "Expand"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(key);
            }}
          >
            {expanded ? "▼" : "▶"}
          </button>
        )}
      </div>
      {expanded && events.length > 0 && (
        <ul className="event-list">
          {events.map((seg, j) => {
            const peak = Math.max(...seg.map((p) => p.speedKmh));
            return (
              <li key={j}>
                <div>
                  {formatTime(seg[0].timestamp)} →{" "}
                  {formatTime(seg[seg.length - 1].timestamp)}
                </div>
                <div className="event-meta">Peak: {peak.toFixed(0)} km/h</div>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
