import { describe, expect, it } from 'bun:test'
import { publicationSource, safeHref } from './media'

describe('CMS links', () => {
  it('allows web addresses and site paths only', () => {
    expect(safeHref('https://example.com/a')).toBe('https://example.com/a')
    expect(safeHref('/cv')).toBe('/cv')
    for (const url of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', '//evil.test', '/\\evil.test', 'nonsense', '', null]) expect(safeHref(url)).toBeNull()
  })
  it('treats a retired host as having no original', () => {
    expect(publicationSource({ url: 'http://repository.ipb.ac.id/handle/1' })).toBeNull()
    expect(publicationSource({ url: 'https://REPOSITORY.ipb.ac.id/handle/1' })).toBeNull()
    expect(publicationSource({ url: 'https://doi.org/10.1' })).toBe('https://doi.org/10.1')
  })
})
