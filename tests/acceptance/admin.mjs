// Stub Admin for the acceptance gate. Synthetic data only; nothing leaves this machine.
import http from 'node:http'
import { MOCK_ABOUT, MOCK_ACHIEVEMENTS, MOCK_BLOGS, MOCK_GUESTBOOK, MOCK_PROJECTS } from '../../src/lib/mock-data.ts'

const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
const ok = (data) => ({ status: 200, body: { success: true, data } })
const notFound = { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Not found' } } }

function fixture(method, url, body) {
  const path = url.pathname.replace('/api/v1/public', '')
  const limited = (rows, fallback) => rows.slice(0, Number(url.searchParams.get('limit')) || fallback)
  if (method === 'GET') {
    if (path === '/about') return ok(structuredClone(MOCK_ABOUT))
    if (path === '/projects') {
      const rows = url.searchParams.get('featured') === 'true' ? MOCK_PROJECTS.filter((item) => item.featured) : MOCK_PROJECTS
      const projects = limited(rows, rows.length)
      return ok({ projects, meta: { total: projects.length, featured: projects.length } })
    }
    if (path.startsWith('/projects/')) {
      const project = MOCK_PROJECTS.find((item) => item.slug === decodeURIComponent(path.slice(10)))
      return project ? ok(project) : notFound
    }
    // Admin defaults to six rows when no limit is sent.
    if (path === '/blogs') { const blogs = limited(MOCK_BLOGS, 6); return ok({ blogs, meta: { total: blogs.length } }) }
    if (path === '/achievements') { const achievements = limited(MOCK_ACHIEVEMENTS, MOCK_ACHIEVEMENTS.length); return ok({ achievements, meta: { total: achievements.length } }) }
    if (path === '/guestbook') return ok({ entries: MOCK_GUESTBOOK })
    if (path === '/bookings/available') {
      const date = tomorrow()
      return ok({ [date]: [{ id: 'slot-1', date, startTime: '10:00', endTime: '10:30', duration: 30 }] })
    }
    return notFound
  }
  if (path === '/bookings') return ok({ id: 'booking-1', status: 'PENDING', date: tomorrow(), time: '10:00', duration: 30 })
  // Admin relays the RAG service's bare reply, without a success envelope.
  if (path === '/rag/chat') return { status: 200, body: {
    sessionId: '00000000-0000-4000-8000-000000000001', message: 'Stub answer.', sources: [], citations: [], suggestedActions: [],
    metadata: { workflow: 'answer', intent: 'general', queryLanguage: 'en', answerLanguage: 'en', retrievalConfidence: 1, abstained: false },
  } }
  return ok({ id: 'stub-1', echo: body?.length ?? 0 })
}

/**
 * Specs steer the stub with `admin.set(rule)`. A rule maps a path prefix below
 * /api/v1/public (or '*') to `{ status, delay, body, raw, drop, method }` or to
 * a function `(result, request) => result`. `admin.requests` records every call.
 */
export async function startAdmin(port) {
  let rules = {}
  const requests = []
  const server = http.createServer(async (request, response) => {
    let body = ''
    for await (const chunk of request) body += chunk
    const url = new URL(request.url, 'http://stub')
    const path = url.pathname.replace('/api/v1/public', '')
    const entry = { method: request.method, path, search: url.search, body, headers: request.headers }
    requests.push(entry)
    const key = Object.keys(rules).filter((item) => item === '*' || path === item || path.startsWith(`${item}/`))
      .filter((item) => typeof rules[item] === 'function' || !rules[item].method || rules[item].method === request.method)
      .sort((a, b) => b.length - a.length)[0]
    let result = fixture(request.method, url, body)
    const rule = key && rules[key]
    if (typeof rule === 'function') result = rule(result, entry) ?? result
    else if (rule) result = { ...result, ...rule }
    if (result.delay) await new Promise((done) => setTimeout(done, result.delay))
    if (result.drop) return request.socket.destroy()
    response.writeHead(result.status ?? 200, { 'Content-Type': result.raw === undefined ? 'application/json' : 'text/html', ...result.headers })
    response.end(result.raw ?? JSON.stringify(result.body))
  })
  await new Promise((done, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', done) })
  return {
    requests,
    set(next = {}) { rules = next; requests.length = 0 },
    close: () => new Promise((done) => { server.closeAllConnections(); server.close(done) }),
  }
}
