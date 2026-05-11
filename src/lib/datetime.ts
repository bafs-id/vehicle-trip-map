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

export function hourKey(d: Date): string {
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
