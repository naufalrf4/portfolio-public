import { describe, expect, it } from 'bun:test';
import { formatMonthYear } from './utils';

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
