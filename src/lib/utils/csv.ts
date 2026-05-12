import Papa from "papaparse";
import { parseTimestamp } from "./datetime";
import type { RawPoint } from "../types";

type Row = { Latitude: string; Longitude: string; CreatedDate: string };

const rowToPoint = (row: Row): RawPoint[] => {
  const lat = Number(row.Latitude);
  const long = Number(row.Longitude);
  const timestamp = parseTimestamp(row.CreatedDate);

  return Number.isFinite(lat) && Number.isFinite(long) && timestamp
    ? [{ lat, long: long, timestamp }]
    : [];
};

export function parseCsv(text: string): RawPoint[] {
  const parsed = Papa.parse<Row>(text, { header: true, skipEmptyLines: true });

  if (parsed.errors.length > 0) {
    throw new Error(`CSV parse error: ${parsed.errors[0].message}`);
  }

  return parsed.data
    .flatMap(rowToPoint)
    .toSorted((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}
