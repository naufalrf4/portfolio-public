import { describe, expect, it } from 'bun:test';
import { MOCK_PROJECTS } from './mock-data';
import { buildProjectSchema } from './seo';

function dateCreated(projectDate: string) {
  return buildProjectSchema({ ...MOCK_PROJECTS[0], projectDate }, 'https://example.test').dateCreated;
}

describe('project date metadata', () => {
  it('preserves the precision of ISO and named calendar dates', () => {
    expect(dateCreated('2026 (ongoing)')).toBe('2026');
    expect(dateCreated('2026-06')).toBe('2026-06');
    expect(dateCreated('June 2026')).toBe('2026-06');
    expect(dateCreated('Jun 2026')).toBe('2026-06');
    expect(dateCreated('June 5, 2026')).toBe('2026-06-05');
    expect(dateCreated('5 June 2026')).toBe('2026-06-05');
  });

  it('omits invalid dates and ranges', () => {
    for (const value of ['2026-02-29', 'February 30, 2026', '2026-13', '2023 - 2024', 'June - July 2026', 'ongoing']) {
      expect(dateCreated(value)).toBeUndefined();
    }
  });
});
