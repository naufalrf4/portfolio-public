import type { ExperienceItem } from '@/types'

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
