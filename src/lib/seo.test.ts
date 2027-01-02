import { describe, expect, it } from 'bun:test';
import { MOCK_ABOUT, MOCK_BLOGS, MOCK_PROJECTS } from './mock-data';
import { existsSync, readdirSync } from 'node:fs';
import shareImages from '../content/share-images.json';
import { buildProfilePageSchema, buildProjectSchema, buildPublicationCollectionSchema, buildSiteSchema, metaDescription, projectShareImage, serializeJsonLd } from './seo';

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

  it('describes the person once, without claiming the business as a profile', () => {
    const about = {
      ...MOCK_ABOUT, avatarUrl: null, roles: ['Engineer'],
      experience: [{ ...MOCK_ABOUT.experience[0], type: 'Education', organization: 'IPB University' }],
      socialLinks: [{ platform: 'github', url: 'https://github.com/someone' }, { platform: 'website', url: 'https://photobon.id' }, { platform: 'email', url: 'mailto:a@b.c' }],
    };
    const [site] = buildSiteSchema(about, 'https://example.test')['@graph'] as Record<string, unknown>[];
    const profile = buildProfilePageSchema(about, { canonicalPath: '/about', description: 'D' }, [], 'https://example.test').mainEntity as Record<string, unknown>;
    for (const person of [site, profile]) expect(person).toMatchObject({
      jobTitle: 'Engineer',
      image: 'https://example.test/assets/profile/portrait.webp',
      alumniOf: [{ '@type': 'EducationalOrganization', name: 'IPB University' }],
      sameAs: ['https://github.com/someone'],
    });
  });

  it('lists the record page when the original host is gone', () => {
    const schema = buildPublicationCollectionSchema([{ ...MOCK_BLOGS[0], url: 'http://repository.ipb.ac.id/handle/1' }], { canonicalPath: '/publications', name: 'P', description: 'P' }, 'https://example.test');
    expect(JSON.stringify(schema)).not.toContain('repository.ipb.ac.id');
    expect(JSON.stringify(schema)).toContain('https://example.test/publications/blog-1');
  });
});

describe('search and share text', () => {
  it('ends a long description on a sentence or a word', () => {
    expect(metaDescription('Short  one.')).toBe('Short one.');
    expect(metaDescription(`${'a'.repeat(100)}. ${'b '.repeat(60)}`)).toBe(`${'a'.repeat(100)}.`);
    const cut = metaDescription('word '.repeat(60));
    expect(cut.length).toBeLessThanOrEqual(160);
    expect(cut).toMatch(/ word…$/);
    expect(metaDescription('x'.repeat(300)).length).toBeLessThanOrEqual(160);
  });

  it('lists exactly the share images that exist', () => {
    expect(shareImages).toEqual(readdirSync('public/media/share').map((name) => name.replace('.jpg', '')).sort());
    expect(existsSync('public/assets/share/naufal.jpg')).toBe(true);
  });

  it('falls back from the card to the cover to the site image', () => {
    const share = (imageUrl: string | null) => projectShareImage({ ...MOCK_PROJECTS[0], imageUrl, images: [] });
    expect(share('/media/monevhub.webp')).toBe('/media/share/monevhub.jpg');
    expect(share('https://assets.naufalrf.net/projects/new.png')).toBe('https://assets.naufalrf.net/projects/new.png');
    expect(share('https://elsewhere.test/x.png')).toBeUndefined();
    expect(share(null)).toBeUndefined();
  });
});
