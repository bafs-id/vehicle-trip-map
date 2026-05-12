# vehicle-trip-map

A proof-of-concept web app for visualizing a vehicle's GPS trajectory on a map, grouping pings into hourly trips, and highlighting segments where the vehicle exceeded a speed threshold.

## Features

- Loads raw GPS pings from a CSV in [public/vehicle_logs/](public/vehicle_logs/)
- Cleans the data by dropping implausible speed spikes and detour spikes
- Buckets pings into hourly trips and computes per-point speed via the haversine formula
- Detects and renders speeding segments (> 50 km/h by default) as red overlays on the route
- Sidebar trip list with expandable speeding events; click a trip to focus the map on it

## Stack

- React 19 + TypeScript
- Vite
- react-leaflet / Leaflet for the map (OpenStreetMap tiles)
- papaparse for CSV parsing

## Getting started

```bash
npm install
npm run dev
```

Then open the URL printed by Vite (usually http://localhost:5173).

## Scripts

- `npm run dev` — start the Vite dev server
- `npm run build` — type-check and build for production
- `npm run preview` — preview the production build
- `npm run lint` — run ESLint

## Configuration

Tunables live in [src/lib/constants.ts](src/lib/constants.ts):

- `VEHICLE` — vehicle id and CSV filename under `public/vehicle_logs/`
- `SPEED_THRESHOLD_KMH` — speed at which a point is flagged as speeding
- `MAX_PLAUSIBLE_SPEED_KMH` — speed spike cutoff used during cleaning
- `SPIKE_DETOUR_RATIO` / `SPIKE_MIN_OFFSET_M` — detour spike heuristics
- `MAP_FALLBACK_CENTER` / `MAP_DEFAULT_ZOOM` — initial map view before data loads

## Project layout

- [src/App.tsx](src/App.tsx) — top-level component, fetches the CSV and wires up state
- [src/components/](src/components/) — `MapView`, `Sidebar`, `FitBounds`
- [src/lib/](src/lib/) — CSV parsing, geo math, trip processing, types, constants
- [public/vehicle_logs/](public/vehicle_logs/) — input CSV files
