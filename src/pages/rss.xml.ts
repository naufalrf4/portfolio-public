import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getBlogs, getProjects, orNull } from '../lib/api';
import { getSiteUrl, serviceUnavailableResponse } from '../lib/site';
import { publicationPath, publicationSource } from '../lib/media';

/** A record with an unusable date stays in the feed without one. */
function toDate(value: string): Date | undefined {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export const GET: APIRoute = async () => {
  const siteUrl = getSiteUrl();
  const [projects, blogs] = await Promise.all([orNull(getProjects()), orNull(getBlogs())]);

  const items = [
    ...(projects?.projects ?? []).map((project) => ({
      title: project.title,
      description: project.summary,
      link: `${siteUrl}/projects/${project.slug}`,
      pubDate: toDate(project.createdAt),
    })),
    ...(blogs?.blogs ?? []).map((blog) => ({
      title: blog.title,
      description: blog.description ?? undefined,
      link: publicationSource(blog) ?? `${siteUrl}${publicationPath(blog)}`,
      pubDate: toDate(blog.publishedAt),
    })),
  ].sort((a, b) => (b.pubDate?.getTime() ?? 0) - (a.pubDate?.getTime() ?? 0));

  const partial = !projects || !blogs;
  // Readers keep their saved items on a 503, but an empty feed reads as "no posts".
  if (partial && items.length === 0) return serviceUnavailableResponse();

  const response = await rss({
    title: 'NaufalRF Portfolio',
    description: 'Projects and publications from Naufal Rizqullah Firdaus.',
    site: siteUrl,
    items,
  });
  if (partial) response.headers.set('Cache-Control', 'no-store');
  return response;
};
