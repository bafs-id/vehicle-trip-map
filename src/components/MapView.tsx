import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
} from "react-leaflet";
import {
  formatTime,
  MAP_DEFAULT_ZOOM,
  MAP_FALLBACK_CENTER,
  SPEEDING_COLOR,
  TRIP_COLOR,
  type Point,
} from "../lib";
import { FitBounds } from "./FitBounds";

type MapViewProps = { tripPoints: Point[]; segments: Point[][] };

export function MapView({ tripPoints, segments }: MapViewProps) {
  const startEnd =
    tripPoints.length > 0
      ? { start: tripPoints[0], end: tripPoints[tripPoints.length - 1] }
      : null;

  return (
    <main className="map-area">
      <MapContainer
        center={[MAP_FALLBACK_CENTER.lat, MAP_FALLBACK_CENTER.long]}
        zoom={MAP_DEFAULT_ZOOM}
      >
        <TileLayer
          attribution='&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {tripPoints.length > 1 && (
          <Polyline
            positions={tripPoints.map((p): [number, number] => [p.lat, p.long])}
            pathOptions={{ color: TRIP_COLOR, weight: 4 }}
          />
        )}
        {segments.map((seg, i) => {
          const startTime = seg[0].timestamp;
          const endTime = seg[seg.length - 1].timestamp;
          const maxSpeed = Math.max(...seg.map((p) => p.speedKmh));
          return (
            <Polyline
              key={i}
              positions={seg.map((p) => [p.lat, p.long])}
              pathOptions={{ color: SPEEDING_COLOR, weight: 5 }}
            >
              <Popup>
                <div>
                  <strong>
                    {formatTime(startTime)} → {formatTime(endTime)}
                  </strong>
                  <br />
                  Peak: {maxSpeed.toFixed(0)} km/h
                </div>
              </Popup>
            </Polyline>
          );
        })}
        {startEnd && (
          <>
            <CircleMarker
              center={[startEnd.start.lat, startEnd.start.long]}
              radius={6}
              pathOptions={{
                color: "#22c55e",
                fillColor: "#22c55e",
                fillOpacity: 1,
              }}
            />
            <CircleMarker
              center={[startEnd.end.lat, startEnd.end.long]}
              radius={6}
              pathOptions={{
                color: SPEEDING_COLOR,
                fillColor: SPEEDING_COLOR,
                fillOpacity: 1,
              }}
            />
          </>
        )}
        <FitBounds points={tripPoints} />
      </MapContainer>
    </main>
  );
}
