import type { APIRoute } from 'astro'
import type { BookingAvailability, BookingSubmissionInput, ContactSubmissionInput } from '@naufalrf/contracts'
import { buildSubmissionProxyHeaders } from '@/lib/submission-context'
import { adminApiUrl } from '@/services/server/config'
import { readBody } from '@/services/server/body'
import { endTime } from './slots'
import { fetchUpstream } from '@/services/server/upstream'

type Channel = 'contact' | 'bookings'
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const idPattern = /^[\w-]{1,128}$/

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

function validTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function validDuration(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 15 && value <= 120
}

export function readSchedule(data: unknown): BookingAvailability | null {
  if (!isRecord(data)) return null
  const schedule: BookingAvailability = {}
  const ids = new Set<string>()
  for (const [date, entries] of Object.entries(data)) {
    if (!validDate(date) || !Array.isArray(entries)) return null
    schedule[date] = []
    for (const entry of entries) {
      if (!isRecord(entry)) return null
      const { id, startTime, duration } = entry
      if (typeof id !== 'string' || !idPattern.test(id) || ids.has(id) || entry.date !== date ||
          !validTime(startTime) || !validDuration(duration) || entry.endTime !== endTime(startTime, duration)) return null
      schedule[date].push({ id, date, startTime, endTime: entry.endTime, duration })
      ids.add(id)
    }
  }
  return schedule
}

export function readSubmission(channel: Channel, input: unknown): ContactSubmissionInput | BookingSubmissionInput | null {
  if (!isRecord(input)) return null
  const value = (name: string) => typeof input[name] === 'string' ? input[name].trim() : ''
  const name = value('name'), email = value('email'), timezone = value('timezone') || undefined
  const turnstileToken = value('turnstileToken')
  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255 ||
      !turnstileToken || turnstileToken.length > 2048 || (timezone && !/^[\w+./-]{1,100}$/.test(timezone))) return null
  const common = { name, email, timezone, turnstileToken }
  if (channel === 'contact') {
    const subject = value('subject'), message = value('message')
    if (!subject || subject.length > 200 || message.length < 20 || message.length > 5000) return null
    return { ...common, subject, message }
  }
  const slotId = value('slotId'), phone = value('phone') || undefined, notes = value('notes') || undefined
  if (!idPattern.test(slotId) || (phone && (phone.length < 8 || phone.length > 20)) ||
      (notes && notes.length > 1000)) return null
  return { ...common, slotId, phone, notes }
}

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function failure(status: number, code = 'UNAVAILABLE', details?: unknown) {
  // Cloudflare replaces 502 and 504 bodies with its own text, which drops the error code.
  return reply({ success: false, error: { code, message: 'The request could not be completed.', details } },
    status >= 500 ? 503 : status)
}

export const availableTimes: APIRoute = async ({ url }) => {
  const [days = '14', duplicate] = url.searchParams.getAll('days')
  if (duplicate !== undefined || !/^(?:[1-9]|[1-8]\d|90)$/.test(days)) return failure(400, 'VALIDATION_ERROR')
  try {
    const response = await fetchUpstream(`${adminApiUrl}/api/v1/public/bookings/available?days=${days}`, {
      signal: AbortSignal.timeout(8000), cache: 'no-store',
    })
    if (!response.ok) return failure(response.status)
    const envelope = await response.json()
    const data = envelope?.success === true ? readSchedule(envelope.data) : null
    return data ? reply({ success: true, data }) : failure(503)
  } catch {
    return failure(503)
  }
}

function rejection(channel: Channel, status: number, error: unknown) {
  if (!isRecord(error)) return failure(status)
  if (channel === 'bookings' && status === 400 && error.message === 'Cannot book a slot in the past')
    return failure(409, 'SLOT_UNAVAILABLE')
  if (error.code === 'VALIDATION_ERROR' && isRecord(error.details)) {
    const fields = Object.keys(error.details).filter(key =>
      ['name', 'email', 'subject', 'message', 'phone', 'notes'].includes(key))
    return failure(status, error.code, fields)
  }
  return failure(status, typeof error.code === 'string' && error.code.startsWith('TURNSTILE_')
    ? 'TURNSTILE_FAILED' : 'REJECTED')
}

export function submission(channel: Channel): APIRoute {
  return async ({ request, clientAddress }) => {
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
      return failure(415, 'INVALID_CONTENT_TYPE')

    let input: unknown
    try {
      input = JSON.parse(await readBody(request, 40_960))
    } catch (error) {
      return failure(error instanceof RangeError ? 413 : 400, 'INVALID_BODY')
    }
    const body = readSubmission(channel, input)
    if (!body) return failure(400, 'VALIDATION_ERROR')
    try {
      const headers = buildSubmissionProxyHeaders({
        request,
        sourcePath: channel === 'contact' ? '/contact' : '/contact#booking',
        timezone: body.timezone,
        clientAddress,
      })
      const response = await fetchUpstream(`${adminApiUrl}/api/v1/public/${channel}`, {
        method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000),
      })
      const result = await response.json()
      if (!response.ok) return rejection(channel, response.status, result?.error)
      const data = result?.data
      if (result?.success !== true || !isRecord(data) || typeof data.id !== 'string' || !data.id) return failure(503)
      const { id, status, date, time, duration } = data
      if (channel === 'contact') return reply({ success: true, data: { id } })
      if ((status !== 'PENDING' && status !== 'CONFIRMED') || !validDate(date) ||
          !validTime(time) || !validDuration(duration)) return failure(503)
      return reply({ success: true, data: { id, status, date, time, duration } })
    } catch {
      return failure(503)
    }
  }
}
