/** Date and number formatting for the public site (en-GB, Ghana time). */
const TZ = "Africa/Accra";

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = {}): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TZ, ...opts });
}

export function formatShortDate(iso: string | null | undefined): string {
  return formatDate(iso, { month: "short" });
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
}

export function dateParts(iso: string) {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString("en-GB", { day: "numeric", timeZone: TZ }),
    weekday: d.toLocaleDateString("en-GB", { weekday: "short", timeZone: TZ }),
    month: d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: TZ }),
  };
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-GB");
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
