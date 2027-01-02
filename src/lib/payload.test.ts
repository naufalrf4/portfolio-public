import { expect, test } from 'bun:test'
import { MOCK_ABOUT, MOCK_PROJECTS } from './mock-data'
import { parseAbout, parseBlogs, parseGuestbook, parseProject, parseProjects } from './payload'

test('unusable payloads throw instead of looking empty', () => {
  for (const data of [null, undefined, 'text', [], {}, { fullName: ' ' }]) expect(() => parseAbout(data)).toThrow()
  for (const data of [null, {}, { projects: null }, { projects: {} }, { projects: [null, { title: 'No slug' }] }]) expect(() => parseProjects(data)).toThrow()
  for (const data of [null, {}, { title: 'No slug' }]) expect(() => parseProject(data)).toThrow()
  expect(parseProjects({ projects: [] })).toEqual([])
})

test('valid records pass through unchanged', () => {
  expect(parseAbout(MOCK_ABOUT)).toEqual(MOCK_ABOUT)
  // Covers from hosts the site does not serve are left out.
  expect(parseProject(MOCK_PROJECTS[0])).toMatchObject({ ...MOCK_PROJECTS[0], imageUrl: null })
})

test('bad rows are dropped and nested nulls become empty', () => {
  const about = parseAbout({ ...MOCK_ABOUT, roles: null, skills: [null, 3, { name: 'Astro' }], socialLinks: null, availabilityStatus: 'maybe' })
  expect(about).toMatchObject({ roles: [], skills: [{ name: 'Astro', category: '', level: 0 }], socialLinks: [], availabilityStatus: null })
  expect(parseProjects({ projects: [null, { slug: 'one', title: 'One', techStack: null, images: [null, {}] }] }))
    .toMatchObject([{ slug: 'one', techStack: [], images: [], featured: false }])
  expect(parseBlogs({ blogs: [{ id: 'a', title: 'A', url: null }, { id: 'b', title: 'B', url: 'https://example.org/' }] }).map(({ id }) => id)).toEqual(['b'])
  expect(parseGuestbook({ entries: [{ id: 'a', message: 'Hi', createdAt: '2026-01-01', user: null }, { id: 'b', message: 'Hi', createdAt: 'x' }] }))
    .toEqual([{ id: 'a', message: 'Hi', createdAt: '2026-01-01', user: { name: null, image: null } }])
})

test('experience rows need a title, an organization and a start date, kept as written', () => {
  const row = { type: 'work', title: 'Role', organization: 'Lab', startDate: '2021 - 2023' }
  const parsed = parseAbout({ ...MOCK_ABOUT, experience: [null, { ...row, startDate: null }, { ...row, title: '' }, row] }).experience
  expect(parsed).toEqual([{ ...row, endDate: null, location: null, description: '', logoUrl: null, skills: [] }])
})
