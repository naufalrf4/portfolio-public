import { describe, expect, it } from 'bun:test';
import { formatCmsDate, formatMonthYear } from './utils';

describe('formatMonthYear', () => {
  it('keeps year-only project dates without inventing a month', () => {
    expect(formatMonthYear('2026')).toBe('2026');
  });

  it('keeps ongoing free-text dates without inventing January', () => {
    expect(formatMonthYear('2026 (ongoing)')).toBe('2026 (ongoing)');
    expect(formatMonthYear(' 2026 (ONGOING) ')).toBe('2026 (ONGOING)');
  });

  it('formats complete month dates for display', () => {
    expect(formatMonthYear('2026-06')).toBe('June 2026');
  });
});

describe('formatCmsDate', () => {
  it('formats the date shapes Admin returns', () => {
    expect(formatCmsDate('2025-03')).toBe('Mar 2025');
    expect(formatCmsDate('2025-02-01')).toBe('Feb 2025');
    expect(formatCmsDate('2026-08-14 07:00:00+07', { year: 'numeric', month: 'short', day: 'numeric' })).toBe('Aug 14, 2026');
  });

  it('returns anything else as written instead of throwing or guessing', () => {
    for (const value of ['2024 - Present', 'Present', 'Batch 3', '2026-02-30', '2025-13', '2024']) {
      expect(formatCmsDate(value)).toBe(value);
    }
    expect(formatCmsDate(null)).toBe('');
  });
});
