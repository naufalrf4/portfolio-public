import type { Achievement, AboutData, BlogLink, Project } from '../types';
import shareImages from '../content/share-images.json';
import { publicationPath, publicationSource, resolveMediaUrl, safeHref } from './media';
import { getSiteUrl } from './site';

export const SITE_TITLE = 'Naufal Rizqullah Firdaus · Full-Stack & IoT Engineer';
export const SITE_DESCRIPTION =
  'Naufal Rizqullah Firdaus builds web applications, IoT devices and AI workflows in Depok, Indonesia. Explore his projects, publications and services.';

const PORTRAIT = '/assets/profile/portrait.webp';
export const DEFAULT_SHARE_IMAGE = '/assets/share/naufal.jpg';

/** Search results cut descriptions near 160 characters, so end on a whole sentence or word. */
export function metaDescription(text: string, limit = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const head = clean.slice(0, limit);
  const sentence = Math.max(...['. ', '! ', '? '].map((end) => head.lastIndexOf(end)));
  if (sentence >= limit / 2) return head.slice(0, sentence + 1);
  const words = clean.slice(0, limit - 1);
  return `${words.slice(0, Math.max(words.lastIndexOf(' '), 1)).replace(/[\s,;:.]+$/, '')}…`;
}

function projectCover(project: Project): string | null {
  return project.imageUrl || project.images?.[0]?.url || null;
}

/**
 * The share card of a project: a 1200 by 630 JPEG when one was made, because
 * not every site shows WebP cards, and otherwise the cover itself.
 */
export function projectShareImage(project: Project): string | undefined {
  const cover = resolveMediaUrl(projectCover(project));
  const name = cover?.match(/^\/media\/([\w-]+)\.webp$/)?.[1];
  if (name && shareImages.includes(name)) return `/media/share/${name}.jpg`;
  return cover && stableImageUrl(cover) ? cover : undefined;
}

/**
 * Canonical `@id` fragments. Schema graphs only resolve into a single entity
 * when every page references the *same* identifier, so these are centralized
 * here rather than re-spelled per page.
 */
export const PERSON_ID = '#person';
export const WEBSITE_ID = '#website';

export function personId(siteUrl = getSiteUrl()): string {
  return `${siteUrl}/${PERSON_ID}`;
}

type JsonLd = Record<string, unknown>;

/**
 * Serializes structured data for an inline script. CMS text may contain
 * `</script>`, which would end the block and run whatever follows it.
 */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(
    /[<\u2028\u2029]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
  );
}

/**
 * Drops empty values so a page never emits `"image": null` or `"sameAs": []`.
 * Schema consumers treat a present-but-empty property as an assertion that the
 * value is genuinely absent, which is worse than omitting it.
 */
function compact(input: JsonLd): JsonLd {
  const output: JsonLd = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === null || value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    output[key] = value;
  }
  return output;
}

function absoluteUrl(path: string | null | undefined, siteUrl: string): string | undefined {
  if (!path) return undefined;
  try {
    return new URL(path, siteUrl).href;
  } catch {
    return undefined;
  }
}

// Signed R2 and legacy GCS URLs can expire before a crawler fetches them.
function isExpiringSignedUrl(url: string): boolean {
  return /[?&]X-Goog-Expires=/i.test(url) || /[?&]X-Amz-Expires=/i.test(url);
}

export function stableImageUrl(
  path: string | null | undefined,
  siteUrl: string = getSiteUrl()
): string | undefined {
  const resolved = absoluteUrl(path, siteUrl);
  if (!resolved) return undefined;
  return isExpiringSignedUrl(resolved) ? undefined : resolved;
}

function isoDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

// `projectDate` is free text (`text()`, validated as `z.string().max(50)`), so it
// carries values like '2025', '2024-06', or a range such as '2023 - 2024'. Schema.org
// Date accepts ISO 8601 at reduced precision, so partial values are emitted as-is
// rather than coerced into a fabricated January 1st, and ranges are dropped instead
// of being guessed at.
function isoPartialDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  // The CMS also contains "2026 (ongoing)". Date.parse would invent January.
  let date = value.trim().replace(/^(\d{4})\s*\(ongoing\)$/i, '$1');
  // Keep the supplied precision for "Jun 2026", "June 5, 2026" and "5 June 2026".
  const named = /^(?:(\d{1,2})\s+)?([a-z]+)(?:\s+(\d{1,2}),?)?\s+(\d{4})$/i.exec(date);
  if (named) {
    const [, dayFirst, monthName, dayLast, year] = named;
    const name = monthName.toLowerCase();
    const month = MONTHS.findIndex((m) => m === name || m.slice(0, 3) === name) + 1;
    if (!month || (dayFirst && dayLast)) return undefined;
    const day = dayFirst || dayLast;
    date = year + '-' + String(month).padStart(2, '0') + (day ? '-' + day.padStart(2, '0') : '');
  }
  if (!/^\d{4}(-\d{2}){0,2}$/.test(date)) return undefined;
  // A round trip catches impossible dates such as February 30.
  return isoDate(date)?.startsWith(date) ? date : undefined;
}

/** Statements about the person that every page makes in the same words. */
function personFacts(about: AboutData, siteUrl: string): JsonLd {
  const schools = (about.experience ?? [])
    .filter((item) => item.type?.trim().toLowerCase() === 'education' && item.organization?.trim())
    .map((item) => ({ '@type': 'EducationalOrganization', name: item.organization }));
  return {
    '@type': 'Person',
    '@id': personId(siteUrl),
    name: about.fullName,
    jobTitle: about.roles?.find((role) => role.trim()),
    image: stableImageUrl(about.avatarUrl, siteUrl) ?? absoluteUrl(PORTRAIT, siteUrl),
    url: siteUrl,
    alumniOf: schools,
    // Only profiles of the person. The CMS lists the business, this site and
    // its subdomains as `website`, and those are not the person.
    sameAs: (about.socialLinks ?? [])
      .filter((link) => link.platform?.trim().toLowerCase() !== 'website' && /^https?:/i.test(link.url ?? ''))
      .map((link) => link.url)
      .filter((url) => safeHref(url)),
  };
}

/**
 * The two entities every other schema refers to by `@id`. It is emitted on
 * every page, so those references always resolve.
 */
export function buildSiteSchema(about: AboutData, siteUrl = getSiteUrl()): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      compact({
        ...personFacts(about, siteUrl),
        description: about.shortBio || about.bio,
      }),
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/${WEBSITE_ID}`,
        name: 'NaufalRF',
        url: siteUrl,
        publisher: { '@id': personId(siteUrl) },
      },
    ],
  };
}

export interface BreadcrumbCrumb {
  name: string;
  path: string;
}

export interface FaqSchemaEntry {
  readonly question: string;
  readonly answer: string;
}

/**
 * BreadcrumbList is one of the few structured-data types Google still renders
 * as a Search feature, so every page below the root should emit one.
 */
export function buildBreadcrumbSchema(crumbs: readonly BreadcrumbCrumb[], siteUrl = getSiteUrl()): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path, siteUrl),
    })),
  };
}

/**
 * `FAQPage` is only valid when the questions and answers are both visible on
 * the page itself, so this takes the same `faqs` array the UI renders rather
 * than a separate copy written for crawlers. Answers are plain text: Google
 * rejects `acceptedAnswer` text containing markup, and these are prose anyway.
 */
export function buildFaqSchema(
  faqs: readonly FaqSchemaEntry[],
  canonicalPath: string,
  siteUrl = getSiteUrl()
): JsonLd {
  const pageUrl = absoluteUrl(canonicalPath, siteUrl);

  return compact({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': pageUrl ? `${pageUrl}#faq` : undefined,
    url: pageUrl,
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  });
}

/**
 * `ProfilePage` is Google's documented type for a page about a single person,
 * and it is the strongest available signal tying this site to the Person
 * entity. `mainEntity` points at the same `@id` the global Person schema
 * declares so the two merge instead of competing.
 */
export function buildProfilePageSchema(
  about: AboutData,
  options: { canonicalPath: string; description: string },
  achievements: readonly Achievement[] = [],
  siteUrl = getSiteUrl()
): JsonLd {
  const skillNames = (about.skills ?? [])
    .map((skill) => skill.name)
    .filter((name): name is string => Boolean(name && name.trim()));

  // `experience` is a single mixed list distinguished only by `type`
  // (work / education / certification / organizational - see
  // components/about/ExperienceTabs.tsx). Certifications legitimately carry no
  // end date, so filtering on `endDate === null` alone would promote every
  // issuer into `worksFor` and claim AWS, Cisco, and Microsoft as employers.
  // Each type must therefore map to the property that is actually true of it.
  const experienceItems = about.experience ?? [];

  const namedOrgsOfType = (type: string, currentOnly = false) =>
    experienceItems
      .filter((item) => item.type?.trim().toLowerCase() === type)
      .filter((item) => Boolean(item.organization?.trim()))
      .filter((item) => (currentOnly ? item.endDate === null : true))
      .map((item) => compact({ '@type': 'Organization', name: item.organization }));

  const worksFor = namedOrgsOfType('work', true);
  const memberOf = namedOrgsOfType('organizational');

  const person = compact({
    ...personFacts(about, siteUrl),
    description: about.shortBio || about.bio || options.description,
    email: about.email ? `mailto:${about.email}` : undefined,
    knowsAbout: skillNames,
    worksFor: worksFor.length > 0 ? worksFor : undefined,
    memberOf: memberOf.length > 0 ? memberOf : undefined,
    homeLocation: about.location
      ? compact({ '@type': 'Place', name: about.location })
      : undefined,
    // Schema.org `award` is a flat text list, not a structured entity - it has
    // no dedicated `Award` type, so each competition result is rendered as a
    // single descriptive string rather than an object.
    award: achievements
      .map((achievement) =>
        [achievement.name, achievement.location, achievement.monthYear].filter(Boolean).join(' — ')
      )
      .filter((entry) => entry.trim().length > 0),
  });

  return compact({
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': absoluteUrl(options.canonicalPath, siteUrl),
    url: absoluteUrl(options.canonicalPath, siteUrl),
    name: `${about.fullName} - About`,
    description: options.description,
    dateModified: isoDate(about.updatedAt),
    isPartOf: { '@id': `${siteUrl}/${WEBSITE_ID}` },
    mainEntity: person,
  });
}

/**
 * A portfolio index is a `CollectionPage` whose `mainEntity` is an ordered
 * `ItemList`. This is semantic organization rather than a rich-result play:
 * it tells a crawler the page is a curated set and names each member, which is
 * what lets an answer engine enumerate the work without guessing from markup.
 */
export function buildProjectCollectionSchema(
  projects: readonly Project[],
  options: { canonicalPath: string; name: string; description: string },
  siteUrl = getSiteUrl()
): JsonLd {
  const pageUrl = absoluteUrl(options.canonicalPath, siteUrl);

  return compact({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl,
    url: pageUrl,
    name: options.name,
    description: options.description,
    isPartOf: { '@id': `${siteUrl}/${WEBSITE_ID}` },
    about: { '@id': personId(siteUrl) },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: projects.length,
      itemListElement: projects.map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: compact({
          '@type': 'CreativeWork',
          '@id': `${siteUrl}/projects/${project.slug}`,
          url: `${siteUrl}/projects/${project.slug}`,
          name: project.title,
          description: project.summary,
          image: stableImageUrl(projectCover(project), siteUrl),
          genre: project.category,
          keywords: project.techStack?.length ? project.techStack.join(', ') : undefined,
          dateModified: isoDate(project.updatedAt),
          author: { '@id': personId(siteUrl) },
        }),
      })),
    },
  });
}

/**
 * The publications list deliberately mixes writing Naufal authored with press
 * coverage written *about* him, and the `Blog` contract carries no authorship
 * field to tell them apart - real `source` values are publisher names like
 * `IPB University`, `Medium`, `Jurnal`, and `Metropolitan`. Guessing from a
 * publisher name would assert authorship of someone else's article, so no
 * `author` is emitted at all: each entry gets its true `publisher` and links
 * to its real off-site `url` while that still resolves. Add `author` here only once the API exposes an
 * explicit authored/coverage flag.
 */
export function buildPublicationCollectionSchema(
  blogs: readonly BlogLink[],
  options: { canonicalPath: string; name: string; description: string },
  siteUrl = getSiteUrl()
): JsonLd {
  const pageUrl = absoluteUrl(options.canonicalPath, siteUrl);

  return compact({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl,
    url: pageUrl,
    name: options.name,
    description: options.description,
    isPartOf: { '@id': `${siteUrl}/${WEBSITE_ID}` },
    about: { '@id': personId(siteUrl) },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: blogs.length,
      itemListElement: blogs.map((blog, index) => {
        // The record page stands in when the original host is gone.
        const url = publicationSource(blog) ?? `${siteUrl}${publicationPath(blog)}`;
        return {
          '@type': 'ListItem',
          position: index + 1,
          item: compact({
            '@type': 'Article',
            '@id': url,
            url,
            headline: blog.title,
            description: blog.description,
            image: stableImageUrl(blog.imageUrl, siteUrl),
            datePublished: isoDate(blog.publishedAt),
            articleSection: blog.category,
            publisher: blog.source ? compact({ '@type': 'Organization', name: blog.source }) : undefined,
          }),
        };
      }),
    },
  });
}

/**
 * A project case study is a `CreativeWork`, not an `Article`: these pages
 * describe something that was built, not a piece of writing. `Article` also
 * implies editorial content Google may evaluate against news/author signals
 * these pages do not have.
 *
 * `author` references the shared Person `@id` rather than restating the name
 * inline, so the case study attaches to the same entity as every other page
 * instead of creating a second, unlinked Person.
 *
 * `dateModified` is normalized through `isoDate`: the Admin API returns Postgres
 * timestamps like `2026-09-01 03:25:31.827+07`, which is NOT valid ISO 8601 -
 * Schema.org requires ISO 8601, so passing the raw value through would emit a
 * date consumers can legitimately reject. `dateCreated` comes from the free-text
 * `projectDate` instead, so it goes through `isoPartialDate` and keeps whatever
 * precision the data actually has.
 */
export function buildProjectSchema(
  project: Project,
  siteUrl = getSiteUrl()
): JsonLd {
  const pageUrl = `${siteUrl}/projects/${project.slug}`;
  const images = (project.images ?? [])
    .map((image) => stableImageUrl(image.url, siteUrl))
    .filter((url): url is string => Boolean(url));
  const primaryImage = stableImageUrl(project.imageUrl, siteUrl);
  const allImages = [...new Set([primaryImage, ...images].filter((u): u is string => Boolean(u)))];

  return compact({
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': pageUrl,
    url: pageUrl,
    name: project.title,
    headline: project.title,
    description: project.summary,
    image: allImages,
    genre: project.category,
    keywords: project.techStack?.length ? project.techStack.join(', ') : undefined,
    dateCreated: isoPartialDate(project.projectDate),
    dateModified: isoDate(project.updatedAt),
    author: { '@id': personId(siteUrl) },
    creator: { '@id': personId(siteUrl) },
    isPartOf: { '@id': `${siteUrl}/${WEBSITE_ID}` },
    // `codeRepository` and `sameAs` are only meaningful when the project
    // actually exposes them; many are client work with neither.
    sameAs: safeHref(project.liveUrl) ? [project.liveUrl] : undefined,
    codeRepository: safeHref(project.repoUrl),
  });
}
