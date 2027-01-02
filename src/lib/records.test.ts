import { describe, expect, it } from 'bun:test'
import type { Achievement, Skill } from '@/types'
import { currentThenNewest, isCurrentRecord, recordPeriod, sampleSkills, sortAchievements, toolkitGroups } from './records'

const today = new Date('2027-01-02T00:00:00Z')
const skill = (name: string, category: string): Skill => ({ name, category, level: 80 })
const award = (name: string, monthYear: string, order = 0, createdAt = '2026-09-01'): Achievement => ({ id: name, name, monthYear, order, createdAt, location: '', photos: [], description: '', externalUrl: null })

describe('career records', () => {
  it('puts current roles first, then the newest, whatever the CMS order', () => {
    const rows = [
      { title: 'Class Manager', startDate: '2025-03', endDate: '2026-07' },
      { title: 'Intern', startDate: '2025-02-01', endDate: '2025-07-31' },
      { title: 'Product Engineer', startDate: '2026-09', endDate: null },
      { title: 'Assistant', startDate: '2025-08', endDate: null },
    ]
    expect([...rows].sort(currentThenNewest(today)).map((row) => row.title)).toEqual(['Product Engineer', 'Assistant', 'Class Manager', 'Intern'])
  })
  it('formats mixed precision the same way', () => {
    expect(recordPeriod({ startDate: '2025-02-01', endDate: '2025-07' })).toBe('Feb 2025 → Jul 2025')
    expect(recordPeriod({ startDate: '2025-08', endDate: null })).toBe('Aug 2025 → now')
    expect(recordPeriod({ startDate: '2025-08', endDate: 'Present' })).toBe('Aug 2025 → now')
  })
  it('shows free text as written and never throws', () => {
    expect(recordPeriod({ startDate: '2024 - Present', endDate: null })).toBe('2024 - Present')
    expect(recordPeriod({ startDate: '2019 - 2021', endDate: null })).toBe('2019 - 2021')
    expect(recordPeriod({ startDate: 'Early 2024', endDate: 'whenever' })).toBe('Early 2024 → whenever')
  })
  it('knows which records still run', () => {
    expect(isCurrentRecord({ startDate: '2024 - Present', endDate: null }, today)).toBe(true)
    expect(isCurrentRecord({ startDate: '2019 - 2021', endDate: null }, today)).toBe(false)
    expect(isCurrentRecord({ startDate: '2025-08', endDate: '2027-01' }, today)).toBe(true)
    expect(isCurrentRecord({ startDate: '2025-08', endDate: '2026-12-31' }, today)).toBe(false)
  })
})

describe('achievements', () => {
  it('keeps the owner order and breaks ties by the newest', () => {
    const rows = [award('a', '2024'), award('b', 'Mar 2026'), award('c', '2026-07'), award('d', '2023', -1), award('e', 'n/a')]
    expect(sortAchievements(rows).map((row) => row.name)).toEqual(['d', 'c', 'b', 'a', 'e'])
  })
})

describe('toolkit', () => {
  it('never loses a skill, whatever its category', () => {
    const skills = [skill('React', 'Frontend'), skill('Go', 'backend '), skill('Git', 'Tools & Workflow'), skill('Chess', 'Board games'), skill('Odd', ''), skill('Docker', 'Cloud & DevOps')]
    const groups = toolkitGroups(skills)
    expect(groups.flatMap((group) => group.skills).length).toBe(skills.length)
    expect(groups.at(-1)).toMatchObject({ name: 'More skills', detail: 'Board games.' })
    expect(new Set(groups.map((group) => group.art)).size).toBe(groups.length)
  })
  it('describes only the categories that are present', () => {
    expect(toolkitGroups([skill('PostgreSQL', 'Database')])[0].detail).toBe('Data storage.')
    expect(toolkitGroups([skill('PostgreSQL', 'Database'), skill('Docker', 'DevOps & Cloud')])[0].detail).toBe('Cloud services, deployment and data storage.')
  })
  it('samples every category and counts the rest', () => {
    const [group] = toolkitGroups([...['a', 'b', 'c', 'd', 'e', 'f'].map((name) => skill(name, 'Database')), skill('Docker', 'DevOps & Cloud')])
    const sample = sampleSkills(group, 5)
    expect(sample.names).toContain('Docker')
    expect(sample).toMatchObject({ more: 2 })
  })
  it('handles a missing list', () => expect(toolkitGroups(null)).toEqual([]))
})
