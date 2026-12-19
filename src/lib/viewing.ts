const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function cleanViewingAt(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2})?)?$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] == null ? null : Number(match[4]);
  const minute = match[5] == null ? null : Number(match[5]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  if (hour != null && (hour > 23 || minute == null || minute > 59)) return null;
  const date = `${match[1]}-${match[2]}-${match[3]}`;
  if (hour == null || minute == null) return date;
  return `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function viewingDateKey(value: string | null | undefined): string | null {
  const cleaned = cleanViewingAt(value ?? null);
  return cleaned ? cleaned.slice(0, 10) : null;
}

export function viewingTimeLabel(value: string | null | undefined): string | null {
  const cleaned = cleanViewingAt(value ?? null);
  if (!cleaned || cleaned.length < 16) return null;
  return cleaned.slice(11, 16);
}

export function formatViewingBadge(value: string | null | undefined): string {
  const cleaned = cleanViewingAt(value ?? null);
  if (!cleaned) return "";
  const month = Number(cleaned.slice(5, 7));
  const day = Number(cleaned.slice(8, 10));
  const time = viewingTimeLabel(cleaned);
  return time ? `${month}月${day}日 ${time} 看房` : `${month}月${day}日 看房`;
}

export function formatViewingDayHeading(dateKey: string): string {
  const month = Number(dateKey.slice(5, 7));
  const day = Number(dateKey.slice(8, 10));
  const weekday = WEEKDAYS[new Date(`${dateKey}T12:00:00+08:00`).getUTCDay()] ?? "";
  return `${month}月${day}日 · ${weekday}`;
}

export function viewingPhase(value: string | null | undefined, now = new Date()): "upcoming" | "done" | null {
  const cleaned = cleanViewingAt(value ?? null);
  if (!cleaned) return null;
  const stamp = cleaned.length === 10 ? `${cleaned}T23:59:00+08:00` : `${cleaned}:00+08:00`;
  return Date.parse(stamp) >= now.getTime() ? "upcoming" : "done";
}

export function toDateInput(value: string | null | undefined): string {
  return viewingDateKey(value) ?? "";
}

export function toTimeInput(value: string | null | undefined): string {
  return viewingTimeLabel(value) ?? "";
}

export function fromDateAndTime(date: string, time: string): string | null {
  if (!date.trim()) return null;
  return cleanViewingAt(time.trim() ? `${date.trim()}T${time.trim()}` : date.trim());
}
