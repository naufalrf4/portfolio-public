import { createAbortSignal, createLogger, createLogShipper, HttpError, isAbortError, isSuccessEnvelope } from '@naufalrf/http';
import type { ProjectsResponse, Project, BlogsResponse, AboutData, AchievementsResponse, GuestbookResponse } from '../types';
import type { LogEntryInput } from '@naufalrf/contracts';
import { adminApiUrl, adminToken, mockData } from '../services/server/config';
import { MOCK_ABOUT, MOCK_ACHIEVEMENTS, MOCK_BLOGS, MOCK_GUESTBOOK, MOCK_PROJECTS } from './mock-data';
import { parseAbout, parseAchievements, parseBlogs, parseGuestbook, parseProject, parseProjects } from './payload';

const API_TIMEOUT_MS = 5000;
/** Time limit for a feed the page can do without, so a slow one does not hold the page. */
export const OPTIONAL_TIMEOUT_MS = 2000;
/** The shared header and footer have a complete fallback, so they wait the least. */
const LAYOUT_TIMEOUT_MS = 1500;
/** Admin returns six publications unless a limit is sent, and never more than 50. */
const MAX_PUBLICATIONS = 50;

function createPublicApiSink(): ((entry: LogEntryInput) => void) | undefined {
  if (!adminToken) return undefined;
  const shipper = createLogShipper({
    endpoint: `${adminApiUrl}/api/v1/internal/logs`,
    token: adminToken,
  });
  return (entry) => shipper.enqueue(entry);
}

export const logger = createLogger({
  service: 'public-astro',
  sink: createPublicApiSink(),
});

// Shown when Admin cannot answer, so contact details survive an outage. Keep the
// email and links identical to the published profile (GET /api/v1/public/about).
export const FALLBACK_ABOUT: AboutData = {
  fullName: 'Naufal Rizqullah Firdaus',
  tagline: null,
  roles: [],
  shortBio: null,
  bio: '',
  email: 'contact@naufalrf.net',
  location: null,
  avatarUrl: null,
  resumeUrl: null,
  availabilityStatus: null,
  skills: [],
  experience: [],
  socialLinks: [
    { platform: 'github', url: 'https://github.com/naufalrf4' },
    { platform: 'linkedin', url: 'https://linkedin.com/in/naufalrf' },
    { platform: 'instagram', url: 'https://instagram.com/naufalrzqf' },
    { platform: 'email', url: 'mailto:contact@naufalrf.net' },
    { platform: 'website', url: 'https://naufalrf.net' },
    { platform: 'website', url: 'https://ngl.naufalrf.net' },
    { platform: 'website', url: 'https://photobon.id' },
  ],
  updatedAt: '',
};

/**
 * Thrown by fetch functions below when the upstream Admin API is unreachable,
 * errors out or answers with an unusable payload, as opposed to genuinely
 * returning an empty result. Callers can catch this specifically to distinguish
 * "nothing to show" from "we couldn't ask".
 */
export class ApiFetchFailedError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'ApiFetchFailedError';
  }
}

/** Turns a failed feed into `null` so the rest of the page can still render. */
export function orNull<T>(feed: Promise<T>): Promise<T | null> {
  return feed.catch((error: unknown) => {
    if (error instanceof ApiFetchFailedError) return null;
    throw error;
  });
}

class ApiClientError extends HttpError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = 'ApiClientError';
  }
}

class ApiNotFoundError extends Error {
  constructor(endpoint: string) {
    super(`Admin API resource not found: ${endpoint}`);
    this.name = 'ApiNotFoundError';
  }
}

async function apiFetch(endpoint: string, timeoutMs: number): Promise<unknown> {
  const url = `${adminApiUrl}${endpoint}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const { signal, cleanup } = createAbortSignal(timeoutMs);

  try {
    const response = await fetch(url, { headers, signal });

    if (!response.ok) {
      if (response.status === 404) {
        throw new ApiNotFoundError(endpoint);
      }
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const json: unknown = await response.json();
    if (!isSuccessEnvelope<unknown>(json)) throw new ApiClientError(`Admin API did not report success for ${endpoint}`);
    return json.data;
  } catch (error) {
    if (isAbortError(error)) {
      throw new ApiClientError(`Admin API request timed out for ${endpoint}`, error);
    }
    if (error instanceof SyntaxError) {
      throw new ApiClientError(`Failed to parse JSON response from ${endpoint}`, error);
    }
    throw error;
  } finally {
    cleanup();
  }
}

export async function getProjects(params?: {
  featured?: boolean;
  category?: string;
  limit?: number;
}, timeoutMs = API_TIMEOUT_MS): Promise<ProjectsResponse> {
  const summarize = (projects: Project[]): ProjectsResponse =>
    ({ projects, meta: { total: projects.length, featured: projects.filter((p) => p.featured).length } });
  if (mockData) {
    let projects = MOCK_PROJECTS;
    if (params?.featured !== undefined) projects = projects.filter((p) => p.featured === params.featured);
    if (params?.category) projects = projects.filter((p) => p.category === params.category);
    if (params?.limit) projects = projects.slice(0, params.limit);
    return summarize(projects);
  }
  const searchParams = new URLSearchParams();
  if (params?.featured !== undefined) searchParams.set('featured', params.featured.toString());
  if (params?.category) searchParams.set('category', params.category);
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  const query = searchParams.toString();
  try {
    return summarize(parseProjects(await apiFetch(`/api/v1/public/projects${query && `?${query}`}`, timeoutMs)));
  } catch (error) {
    logger.error('Failed to fetch projects from Admin API', error, { params });
    throw new ApiFetchFailedError('Failed to fetch projects from Admin API', error);
  }
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  if (mockData) return MOCK_PROJECTS.find((project) => project.slug === slug) ?? null;
  try {
    return parseProject(await apiFetch(`/api/v1/public/projects/${encodeURIComponent(slug)}`, API_TIMEOUT_MS));
  } catch (error) {
    if (error instanceof ApiNotFoundError) return null;
    logger.error('Failed to fetch project by slug from Admin API', error, { slug });
    throw new ApiFetchFailedError('Failed to fetch project by slug from Admin API', error);
  }
}

/** Newest publications first. Without a limit this asks for as many as Admin returns. */
export async function getBlogs(limit = MAX_PUBLICATIONS, timeoutMs = API_TIMEOUT_MS): Promise<BlogsResponse> {
  if (mockData) {
    const blogs = MOCK_BLOGS.slice(0, limit);
    return { blogs, meta: { total: blogs.length } };
  }
  try {
    const blogs = parseBlogs(await apiFetch(`/api/v1/public/blogs?limit=${limit}`, timeoutMs));
    if (blogs.length >= MAX_PUBLICATIONS) logger.warn('Publications reached the Admin limit; older ones are not listed');
    return { blogs, meta: { total: blogs.length } };
  } catch (error) {
    logger.error('Failed to fetch blogs from Admin API', error, { limit });
    throw new ApiFetchFailedError('Failed to fetch blogs from Admin API', error);
  }
}

/**
 * Fetches the About/profile data and throws `ApiFetchFailedError` on failure.
 * Pages should use `getPageAbout` or `getAboutSafe`, which share one request.
 */
export async function getAbout(timeoutMs = API_TIMEOUT_MS): Promise<AboutData> {
  if (mockData) return MOCK_ABOUT;
  try {
    return parseAbout(await apiFetch('/api/v1/public/about', timeoutMs));
  } catch (error) {
    logger.error('Failed to fetch about data from Admin API', error);
    throw new ApiFetchFailedError('Failed to fetch about data from Admin API', error);
  }
}

// The page and its layout both need the profile. Keyed by the incoming request, so
// an entry is never shared between visitors and disappears with its request.
const pageAbout = new WeakMap<Request, Promise<AboutData>>();

/** One About request per page render. The first caller sets the time limit. */
export function getPageAbout(request: Request, timeoutMs = API_TIMEOUT_MS): Promise<AboutData> {
  let about = pageAbout.get(request);
  if (!about) {
    about = getAbout(timeoutMs);
    pageAbout.set(request, about);
  }
  return about;
}

/** Makes the layout use the built-in profile, for pages that must not wait for Admin. */
export function skipAbout(request: Request): void {
  pageAbout.set(request, Promise.resolve(FALLBACK_ABOUT));
}

/** Best-effort About data for callers that must never throw. Never waits for long. */
export function getAboutSafe(request?: Request): Promise<AboutData> {
  const about = request ? getPageAbout(request, LAYOUT_TIMEOUT_MS) : getAbout(LAYOUT_TIMEOUT_MS);
  return about.catch(() => FALLBACK_ABOUT);
}

export async function getAchievements(limit?: number, timeoutMs = API_TIMEOUT_MS): Promise<AchievementsResponse> {
  if (mockData) {
    const achievements = limit ? MOCK_ACHIEVEMENTS.slice(0, limit) : MOCK_ACHIEVEMENTS;
    return { achievements, meta: { total: achievements.length } };
  }
  const query = limit ? `?limit=${limit}` : '';
  try {
    const achievements = parseAchievements(await apiFetch(`/api/v1/public/achievements${query}`, timeoutMs));
    return { achievements, meta: { total: achievements.length } };
  } catch (error) {
    logger.error('Failed to fetch achievements from Admin API', error, { limit });
    throw new ApiFetchFailedError('Failed to fetch achievements from Admin API', error);
  }
}

export async function getGuestbookEntries(timeoutMs = API_TIMEOUT_MS): Promise<GuestbookResponse> {
  if (mockData) return { entries: MOCK_GUESTBOOK };
  try {
    return { entries: parseGuestbook(await apiFetch('/api/v1/public/guestbook', timeoutMs)) };
  } catch (error) {
    logger.error('Failed to fetch guestbook entries from Admin API', error);
    throw new ApiFetchFailedError('Failed to fetch guestbook entries from Admin API', error);
  }
}
