const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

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
