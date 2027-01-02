import type { Achievement, ExperienceItem, Skill } from '@/types'
import { formatCmsDate, parseCmsDate } from './utils'

/** Keep the API's record vocabulary aligned with the archive's visible tabs. */
export type ExperienceCategory = 'work' | 'education' | 'organizational' | 'certification'

export function normalizeExperienceCategory(item: Pick<ExperienceItem, 'type'>): ExperienceCategory {
  const type = String(item.type || '').trim().toLowerCase()
  if (type === 'education' || type.includes('educat')) return 'education'
  if (type === 'certification' || type.includes('certif')) return 'certification'
  if (type === 'organizational' || type.includes('organiz') || type.includes('community')) return 'organizational'
  return 'work'
}

export function isExperienceCategory(item: Pick<ExperienceItem, 'type'>, category: ExperienceCategory) {
  return normalizeExperienceCategory(item) === category
}

type Dated = Pick<ExperienceItem, 'startDate' | 'endDate'>

const ONGOING = /\b(present|now|current|ongoing)\b/i
const calendarPart = (value?: string | null) => /\d{4}(-\d{2}(-\d{2})?)?/.exec(String(value ?? ''))?.[0] ?? ''
const newestFirst = (a: string, b: string) => b.localeCompare(a)

/** True while a record is still running. Older records keep a whole range such as "2024 - Present" in the start date. */
export function isCurrentRecord({ startDate, endDate }: Dated, today = new Date()): boolean {
  if (!endDate) return Boolean(parseCmsDate(startDate)) || /^\d{4}$/.test(String(startDate).trim()) || ONGOING.test(String(startDate))
  if (ONGOING.test(endDate)) return true
  const end = calendarPart(endDate)
  const now = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(today)
  return end !== '' && end >= now.slice(0, end.length)
}

/** One date range for the quick profile, the journey and the personnel file. */
export function recordPeriod(item: Dated, separator = ' → ', open = 'now'): string {
  const start = formatCmsDate(item.startDate)
  if (item.endDate && !ONGOING.test(item.endDate)) return [start, formatCmsDate(item.endDate)].filter(Boolean).join(separator)
  return isCurrentRecord(item) && !ONGOING.test(start) ? `${start}${separator}${open}` : start
}

export function byStartDate(a: Dated, b: Dated): number {
  return calendarPart(a.startDate).localeCompare(calendarPart(b.startDate))
}

export function currentThenNewest(today = new Date()) {
  return (a: Dated, b: Dated) => Number(isCurrentRecord(b, today)) - Number(isCurrentRecord(a, today)) || byStartDate(b, a)
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
/** `monthYear` is free text: "2024", "Jul 2026" and "2025-03" all occur. */
function achievementDate({ monthYear }: Achievement): string {
  const text = String(monthYear ?? '').toLowerCase()
  const date = calendarPart(text)
  const month = MONTHS.findIndex((name) => new RegExp(`\\b${name}`).test(text)) + 1
  return date.length === 4 && month ? `${date}-${String(month).padStart(2, '0')}` : date
}

/** The owner's order first, then the newest, so a shared order value never leaves the result to chance. */
export function sortAchievements(items: readonly Achievement[]): Achievement[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) ||
    newestFirst(achievementDate(a), achievementDate(b)) || newestFirst(String(a.createdAt), String(b.createdAt)))
}

// Each category brings its own words, so a description never names something that is not listed.
const TOOLKIT: { name: string; art: string; sources: Record<string, string[]> }[] = [
  { name: 'Software', art: 'TerminalConsole', sources: { Frontend: ['web platforms'], 'Web Development': ['web platforms'], Backend: ['APIs'], 'Systems & Languages': ['applications'], Language: ['applications'], Languages: ['applications'] } },
  { name: 'Hardware & IoT', art: 'CircuitAssembly', sources: { 'IoT & Hardware': ['embedded devices', 'telemetry', 'live monitoring'], 'IoT Systems': ['embedded devices', 'telemetry', 'live monitoring'] } },
  { name: 'Infrastructure', art: 'NetworkRelay', sources: { 'DevOps & Cloud': ['cloud services', 'deployment'], 'Cloud & DevOps': ['cloud services', 'deployment'], Cloud: ['cloud services', 'deployment'], Database: ['data storage'], 'Data & Backend': ['data storage'] } },
  { name: 'AI & automation', art: 'IntelligenceCore', sources: { 'Agentic AI': ['coding agents', 'repeatable workflows'], 'AI & Automation': ['AI systems', 'repeatable workflows'], 'Testing & Automation': ['testing'] } },
  { name: 'Tools & design', art: 'ArchiveCabinet', sources: { 'Tools & Design': ['prototypes', 'collaboration', 'interface design'], 'Tools & Workflow': ['everyday development tools'] } },
]
const key = (category: string) => String(category ?? '').trim().toLowerCase()
const sentence = (words: string[]) => {
  const text = new Intl.ListFormat('en-GB').format([...new Set(words)])
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`
}

export interface ToolkitGroup { name: string; art: string; detail: string; skills: Skill[] }

/** Every listed skill lands in exactly one group; categories nobody mapped share the last one. */
export function toolkitGroups(skills: readonly Skill[] | null | undefined): ToolkitGroup[] {
  const left = new Set(skills ?? [])
  const groups = TOOLKIT.map(({ name, art, sources }) => {
    const found: Skill[] = []
    const words: string[] = []
    for (const [category, phrases] of Object.entries(sources)) {
      const matches = [...left].filter((skill) => key(skill.category) === key(category))
      if (matches.length) words.push(...phrases)
      for (const skill of matches) { found.push(skill); left.delete(skill) }
    }
    return { name, art, skills: found, detail: found.length ? sentence(words) : '' }
  })
  const rest = [...left]
  const categories = rest.map((skill) => String(skill.category ?? '').trim()).filter(Boolean)
  if (rest.length) groups.push({ name: 'More skills', art: 'ReadingChip', skills: rest, detail: categories.length ? sentence(categories) : 'Other skills I use.' })
  return groups.filter((group) => group.skills.length)
}

/** A short list that takes turns between categories, so the first one cannot crowd out the rest. */
export function sampleSkills({ skills }: ToolkitGroup, limit = 6): { names: string[]; more: number } {
  const queues = [...Map.groupBy(skills, (skill) => key(skill.category)).values()]
  const names = Array.from({ length: Math.max(0, ...queues.map((queue) => queue.length)) }, (_, turn) => queues.flatMap((queue) => queue[turn]?.name ?? [])).flat()
  return { names: names.slice(0, limit), more: Math.max(0, names.length - limit) }
}
