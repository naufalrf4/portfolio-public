import { expect, test } from 'bun:test'
import { fixedReply, readConfirmation, readReply, safeLink, segments } from './protocol'

const origin = 'https://portfolio.example'
const sessionId = '11111111-1111-4111-8111-111111111111'
const actionId = '22222222-2222-4222-8222-222222222222'

test('links reach known pages here and web pages elsewhere, nothing else', () => {
  expect(safeLink('/projects/monevhub', origin)).toBe('/projects/monevhub')
  expect(safeLink('/blogs', origin)).toBe('/publications')
  expect(safeLink('/ai-chatbot', origin)).toBe('/chat')
  expect(safeLink(origin + '/about', origin)).toBe('/about')
  expect(safeLink('https://github.com/x', origin)).toBe('https://github.com/x')
  for (const target of ['javascript:alert(1)', 'data:text/html,x', '//evil.example', '/\\evil.example', 'https://a:b@evil.example', '/api/cv', '/auth/sign-in', '/made-up', '', 7, null])
    expect(safeLink(target, origin)).toBeUndefined()
})

test('only the service contract is accepted as a reply', () => {
  const reply = { sessionId, message: ' Hi ' }
  expect(readReply(reply, origin)).toEqual({ sessionId, message: 'Hi', links: [], action: undefined })
  for (const junk of [null, [], 'Hi', { message: 'Hi' }, { sessionId, message: '' }, { sessionId: 'x', message: 'Hi' }, { success: true, data: reply }])
    expect(readReply(junk, origin)).toBeUndefined()
})

test('an action needs a valid ID, a known tool and a list of missing fields', () => {
  const action = { actionId, tool: 'create_booking', description: 'Book', missingFields: ['slotId'], slotOptions: [{ slotId: 's1', label: 'Mon' }, { slotId: 's2' }, null] }
  const read = (pendingAction: unknown) => readReply({ sessionId, message: 'Hi', pendingAction }, origin)?.action
  expect(read(action)).toEqual({ actionId, sessionId, tool: 'create_booking', description: 'Book', missing: ['slotId'], slots: [{ id: 's1', label: 'Mon' }] })
  for (const change of [{ actionId: 'x' }, { tool: 'delete_all' }, { description: '' }, { missingFields: undefined }, { missingFields: [3] }])
    expect(read({ ...action, ...change })).toBeUndefined()
  expect(readConfirmation({ success: 'true' })).toBeUndefined()
})

test('formatting keeps text and drops unsafe targets', () => {
  expect(segments('See **this** at https://a.example/x.', origin)).toEqual([
    { text: 'See ' }, { text: 'this', strong: true }, { text: ' at ' },
    { text: 'https://a.example/x', href: 'https://a.example/x' }, { text: '.' },
  ])
  expect(segments('[https://naufalrf.net/contact](https://evil.example/x)', origin)).toEqual([{ text: 'https://evil.example/x', href: 'https://evil.example/x' }])
  expect(segments('[the docs](https://a.example/x)', origin)).toEqual([{ text: 'the docs', href: 'https://a.example/x' }])
  expect(segments('[a](javascript:x)', origin)).toEqual([{ text: 'a', href: undefined }])
})

test('every fixed reply links to a real page', () => {
  for (const question of ['Book a call', 'email him', 'IoT', 'Where does Naufal work?', 'articles', 'anything']) {
    const { links } = fixedReply(question)
    expect(links.length).toBeGreaterThan(0)
    for (const { href } of links) expect(safeLink(href, origin)).toBe(href)
  }
})
