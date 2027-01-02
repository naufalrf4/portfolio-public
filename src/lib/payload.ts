import type { AboutData, Achievement, BlogLink, ExperienceItem, GuestbookEntry, Project } from '../types'
import { resolveMediaUrl } from './media'

/**
 * Shape checks for Admin responses. A payload that cannot be used throws, and the
 * getters in api.ts turn that into ApiFetchFailedError. Bad rows are dropped and
 * missing nested values become empty, so templates never throw halfway through a page.
 */
type Row = Record<string, unknown>

const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value)
const filled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''
const text = (value: unknown) => typeof value === 'string' ? value : ''
const optional = (value: unknown) => filled(value) ? value : null
const strings = (value: unknown) => Array.isArray(value) ? value.filter(filled) : []
const rows = (value: unknown) => Array.isArray(value) ? value.filter(isRow) : []
const validDate = (value: unknown): value is string => filled(value) && !Number.isNaN(Date.parse(value))

function list<T>(data: unknown, key: string, parse: (row: Row) => T | null): T[] {
  const source = isRow(data) ? data[key] : undefined
  if (!Array.isArray(source)) throw new TypeError(`Expected "${key}" to be a list`)
  const parsed = source.flatMap((row) => (isRow(row) ? parse(row) : null) ?? [])
  // Rows that all fail mean a broken feed, which must not be shown as an empty one.
  if (source.length && !parsed.length) throw new TypeError(`No usable rows in "${key}"`)
  return parsed
}

function parseExperience(row: Row): ExperienceItem | null {
  // Dates are free text in old records, so templates format them and keep what they cannot parse.
  if (!filled(row.title) || !filled(row.organization) || !filled(row.startDate)) return null
  return {
    type: text(row.type), title: row.title, organization: row.organization, startDate: row.startDate, endDate: optional(row.endDate),
    location: optional(row.location), description: text(row.description), logoUrl: optional(row.logoUrl), skills: strings(row.skills),
  }
}

export function parseAbout(data: unknown): AboutData {
  if (!isRow(data) || !filled(data.fullName)) throw new TypeError('Expected a profile with a name')
  const status = data.availabilityStatus
  return {
    fullName: data.fullName,
    tagline: optional(data.tagline),
    roles: strings(data.roles),
    shortBio: optional(data.shortBio),
    bio: text(data.bio),
    email: text(data.email),
    location: optional(data.location),
    avatarUrl: optional(data.avatarUrl),
    resumeUrl: optional(data.resumeUrl),
    availabilityStatus: status === 'available' || status === 'busy' || status === 'unavailable' ? status : null,
    skills: rows(data.skills).flatMap((row) => filled(row.name)
      ? [{ name: row.name, category: text(row.category), level: typeof row.level === 'number' ? row.level : 0 }] : []),
    experience: rows(data.experience).flatMap((row) => parseExperience(row) ?? []),
    socialLinks: rows(data.socialLinks).flatMap((row) => filled(row.url) ? [{ platform: text(row.platform), url: row.url }] : []),
    updatedAt: text(data.updatedAt),
  }
}

export function parseProject(data: unknown): Project {
  if (!isRow(data) || !filled(data.slug) || !filled(data.title)) throw new TypeError('Expected a project with a title and slug')
  return {
    id: text(data.id),
    title: data.title,
    slug: data.slug,
    summary: text(data.summary),
    description: text(data.description),
    content: optional(data.content),
    category: text(data.category),
    techStack: strings(data.techStack),
    liveUrl: optional(data.liveUrl),
    repoUrl: optional(data.repoUrl),
    imageUrl: resolveMediaUrl(optional(data.imageUrl)),
    featured: data.featured === true,
    createdAt: text(data.createdAt),
    updatedAt: text(data.updatedAt),
    projectDate: optional(data.projectDate),
    images: rows(data.images).flatMap((row, index) => filled(row.url) ? [{
      id: text(row.id), url: resolveMediaUrl(row.url, row.url) || row.url, alt: optional(row.alt), caption: optional(row.caption),
      order: typeof row.order === 'number' ? row.order : index,
    }] : []),
  }
}

export const parseProjects = (data: unknown): Project[] => list(data, 'projects', (row) =>
  filled(row.slug) && filled(row.title) ? parseProject(row) : null)

export const parseBlogs = (data: unknown): BlogLink[] => list(data, 'blogs', (row) =>
  filled(row.id) && filled(row.title) && filled(row.url) ? {
    id: row.id,
    url: row.url,
    title: row.title,
    description: optional(row.description),
    imageUrl: resolveMediaUrl(optional(row.imageUrl)),
    source: text(row.source),
    category: optional(row.category),
    publishedAt: text(row.publishedAt),
  } : null)

export const parseAchievements = (data: unknown): Achievement[] => list(data, 'achievements', (row) =>
  filled(row.name) ? {
    id: text(row.id),
    name: row.name,
    location: text(row.location),
    monthYear: text(row.monthYear),
    photos: strings(row.photos).map((photo) => resolveMediaUrl(photo, photo) || photo),
    description: text(row.description),
    externalUrl: optional(row.externalUrl),
    order: typeof row.order === 'number' ? row.order : 0,
    createdAt: text(row.createdAt),
  } : null)

export const parseGuestbook = (data: unknown): GuestbookEntry[] => list(data, 'entries', (row) => {
  const user = isRow(row.user) ? row.user : {}
  return filled(row.id) && filled(row.message) && validDate(row.createdAt)
    ? { id: row.id, message: row.message, createdAt: row.createdAt, user: { name: optional(user.name), image: optional(user.image) } }
    : null
})
