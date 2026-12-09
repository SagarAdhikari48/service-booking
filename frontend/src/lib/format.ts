// Display helpers: the API sends raw values, the UI shows friendly ones.

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "NPR",
  maximumFractionDigits: 2,
});

/** "2500.00" -> "NPR 2,500.00" */
export function formatPrice(value: string | number): string {
  return currency.format(Number(value));
}

/** ISO string -> "20 Dec 2026, 10:00 AM" in the user's own time zone */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** 90 -> "1 h 30 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** "IN_PROGRESS" -> "In progress" */
export function formatStatus(status: string): string {
  const text = status.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Local date "2026-12-20" + time "10:00" -> ISO string with timezone (UTC) */
export function toIsoDateTime(date: string, time: string): string {
  return new Date(`${date}T${time}:00`).toISOString();
}

/** Today's date as "YYYY-MM-DD" in local time (for <input type="date" min=...>) */
export function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}