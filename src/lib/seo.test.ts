import { describe, expect, it } from 'bun:test';
import { MOCK_ABOUT, MOCK_BLOGS, MOCK_PROJECTS } from './mock-data';
import { buildProjectSchema, buildPublicationCollectionSchema, buildSiteSchema, serializeJsonLd } from './seo';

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

describe('structured data output', () => {
  it('cannot be closed early by CMS text and still parses', () => {
    const data = { name: '</script><script>x()</script><!-- \u2028\u2029' };
    const json = serializeJsonLd(data);
    expect(json).not.toMatch(/[<\u2028\u2029]/);
    expect(JSON.parse(json)).toEqual(data);
  });

  it('defines both entities the other schemas point at', () => {
    const graph = buildSiteSchema({ ...MOCK_ABOUT, socialLinks: [{ platform: 'x', url: 'javascript:x()' }, { platform: 'email', url: 'mailto:a@b.c' }] }, 'https://example.test')['@graph'] as Record<string, unknown>[];
    expect(graph.map((item) => item['@id'])).toEqual(['https://example.test/#person', 'https://example.test/#website']);
    expect(graph[0].sameAs).toBeUndefined();
  });

  it('lists the record page when the original host is gone', () => {
    const schema = buildPublicationCollectionSchema([{ ...MOCK_BLOGS[0], url: 'http://repository.ipb.ac.id/handle/1' }], { canonicalPath: '/publications', name: 'P', description: 'P' }, 'https://example.test');
    expect(JSON.stringify(schema)).not.toContain('repository.ipb.ac.id');
    expect(JSON.stringify(schema)).toContain('https://example.test/publications/blog-1');
  });
});
