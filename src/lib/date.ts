const TEHRAN_TIMEZONE = "Asia/Tehran";

const tehranDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TEHRAN_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const tehranTimePartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TEHRAN_TIMEZONE,
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const persianDateFormatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: TEHRAN_TIMEZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
});

/** Returns today's date in Asia/Tehran as YYYY-MM-DD. */
export function getTehranDateString(now: Date = new Date()): string {
  return tehranDateFormatter.format(now);
}

/** Returns yesterday's date in Asia/Tehran as YYYY-MM-DD (DST-safe). */
export function getTehranPreviousDateString(now: Date = new Date()): string {
  const todayKey = getTehranDateString(now);
  const [year, month, day] = todayKey.split("-").map(Number);
  const prevNoonUtc = new Date(Date.UTC(year, month - 1, day - 1, 12, 0, 0));
  return prevNoonUtc.toISOString().slice(0, 10);
}

/** Formats a YYYY-MM-DD Tehran date string in readable Persian (e.g. ۱۲ آذر ۱۴۰۵). */
export function formatPersianDate(isoDate: string): string {
  const safe = new Date(`${isoDate}T12:00:00+03:30`);
  if (Number.isNaN(safe.getTime())) return isoDate;
  return persianDateFormatter.format(safe);
}

/** Returns remaining seconds until the next Tehran midnight (00:00 Asia/Tehran). */
export function getSecondsUntilTehranMidnight(now: Date = new Date()): number {
  const parts = tehranTimePartsFormatter.formatToParts(now);
  const hourRaw = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const second = Number(parts.find((p) => p.type === "second")?.value ?? 0);

  const elapsed = hour * 3600 + minute * 60 + second;
  const remaining = 86400 - elapsed;
  return remaining <= 0 ? 86400 : remaining;
}

export function formatCountdownHMS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

