const JAKARTA_TIME_ZONE = 'Asia/Jakarta';
const JAKARTA_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: JAKARTA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function getValidDate(date: string | Date): Date {
  return typeof date === 'string' ? new Date(date) : date;
}

function toJakartaDate(date: string | Date): Date {
  const source = getValidDate(date);
  const parts = JAKARTA_DATE_FORMATTER.formatToParts(source);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return new Date(
    Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second)
    )
  );
}

export function formatDate(date: string | Date): string {
  const d = getValidDate(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: JAKARTA_TIME_ZONE,
  });
}

export function formatDateShort(date: string | Date): string {
  return getValidDate(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: JAKARTA_TIME_ZONE,
  });
}

const CMS_DATE = /^(\d{4})-(\d{2})(?:-(\d{2})(?:[T ]\d{2}:\d{2}.*)?)?$/;

/** The instant behind a CMS date such as `2025-03` or `2026-08-14 07:00:00+07`, or null for free text. */
export function parseCmsDate(value: string | null | undefined): Date | null {
  const text = String(value ?? '').trim();
  const [, year, month, day] = CMS_DATE.exec(text) ?? [];
  // `new Date()` alone turns "Batch 3" into 2001 and February 30 into March.
  if (!year || Number(day ?? 1) > new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate()) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats a CMS date. Anything that is not a date is returned as written, so one bad record cannot break a page. */
export function formatCmsDate(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short' }
): string {
  const date = parseCmsDate(value);
  if (!date) return String(value ?? '').trim();
  return new Intl.DateTimeFormat('en', { timeZone: JAKARTA_TIME_ZONE, ...options }).format(date);
}

// `projectDate` is a free-text column, so it also holds '2025' or '2023 - 2024'.
export function formatMonthYear(value: string | null | undefined): string {
  return formatCmsDate(value, { year: 'numeric', month: 'long' });
}

export function getJakartaYear(date: string | Date = new Date()): number {
  return Number(
    getValidDate(date).toLocaleDateString('en-CA', {
      year: 'numeric',
      timeZone: JAKARTA_TIME_ZONE,
    })
  );
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

export function formatDistanceToNow(date: string | Date): string {
  const now = toJakartaDate(new Date());
  const targetDate = toJakartaDate(date);
  const diff = Math.max(0, now.getTime() - targetDate.getTime());

  if (diff < MINUTE) {
    return 'just now';
  }

  if (diff < HOUR) {
    const minutes = Math.floor(diff / MINUTE);
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  }

  if (diff < DAY) {
    const hours = Math.floor(diff / HOUR);
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  }

  if (diff < WEEK) {
    const days = Math.floor(diff / DAY);
    return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  }

  if (diff < MONTH) {
    const weeks = Math.floor(diff / WEEK);
    return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
  }

  if (diff < YEAR) {
    const months = Math.floor(diff / MONTH);
    return `${months} ${months === 1 ? 'month' : 'months'} ago`;
  }

  const years = Math.floor(diff / YEAR);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
}
