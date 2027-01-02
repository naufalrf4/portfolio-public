import { cleanDestination } from '@/lib/routes'
import { pageName } from '@/features/telemetry/policy'

// Contract: apps/rag-service/src/types.ts. Admin relays the service's JSON
// unchanged, so a successful reply has no { success, data } envelope.
export interface ChatLink { href: string; label: string }
export interface SlotOption { id: string; label: string }
export interface PendingAction {
  actionId: string
  sessionId: string
  tool: string
  description: string
  missing: string[]
  slots: SlotOption[]
}
export interface ChatReply { sessionId: string; message: string; links: ChatLink[]; action?: PendingAction }
export interface ConfirmReply { success: boolean; message: string }

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const tools = ['create_booking', 'send_message', 'submit_guestbook']
// Pages the service still suggests under names from the previous site.
const renamed: Record<string, string> = {
  '/blogs': '/publications', '#featured-projects': '/projects', '#projects': '/projects',
  '#about': '/about', '#contact': '/contact',
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : []

/** Model output picks these targets: only known pages here and plain web links elsewhere. */
export function safeLink(target: unknown, origin: string): string | undefined {
  if (typeof target !== 'string' || !target || target.length > 2000 || /[\s\\]|^\/\//.test(target)) return
  let url: URL
  try { url = new URL(Object.hasOwn(renamed, target) ? renamed[target] : target, origin) } catch { return }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return
  if (url.origin !== origin) return url.href
  const path = cleanDestination(url) ?? url.pathname + url.search + url.hash
  return pageName(path) ? path : undefined
}

function readLinks(reply: Record<string, unknown>, origin: string): ChatLink[] {
  const links: ChatLink[] = []
  const add = (target: unknown, label: string) => {
    const href = safeLink(target, origin)
    if (href && label && links.length < 5 && !links.some((link) => link.href === href)) links.push({ href, label })
  }
  for (const action of list(reply.suggestedActions)) {
    if (isRecord(action) && action.type === 'open_page') add(action.target, text(action.label, 90))
  }
  for (const citation of list(reply.citations)) {
    if (!isRecord(citation)) continue
    const label = text(citation.title, 90) || text(citation.routeLabel, 90)
    add(citation.route, label && `Source: ${label}`)
  }
  return links
}

function readAction(value: unknown, sessionId: string): PendingAction | undefined {
  if (!isRecord(value) || typeof value.actionId !== 'string' || !uuid.test(value.actionId)) return
  const description = text(value.description, 1200), tool = text(value.tool, 40)
  const missing = list(value.missingFields).map((field) => text(field, 90))
  if (!tools.includes(tool) || !description || !Array.isArray(value.missingFields) || missing.includes('')) return
  const slots: SlotOption[] = []
  if (missing.includes('slotId')) {
    for (const option of list(value.slotOptions).slice(0, 20)) {
      if (!isRecord(option)) continue
      const id = text(option.slotId, 128), label = text(option.label, 150)
      if (id && label) slots.push({ id, label })
    }
  }
  return { actionId: value.actionId, sessionId, tool, description, missing, slots }
}

export function readReply(value: unknown, origin: string): ChatReply | undefined {
  if (!isRecord(value)) return
  const message = text(value.message, 16_000)
  if (!message || typeof value.sessionId !== 'string' || !uuid.test(value.sessionId)) return
  return {
    sessionId: value.sessionId,
    message,
    links: readLinks(value, origin),
    action: readAction(value.pendingAction, value.sessionId),
  }
}

export function readConfirmation(value: unknown): ConfirmReply | undefined {
  if (!isRecord(value) || typeof value.success !== 'boolean') return
  return { success: value.success, message: text(value.message, 1200) }
}

export interface Segment { text: string; strong?: boolean; href?: string }

/** The only formatting taken from an answer: bold, links and line breaks. */
export function segments(message: string, origin: string): Segment[] {
  const source = message.replace(/^#{1,6}\s+/gm, '').replace(/^(\s*)[*-]\s+/gm, '$1• ')
  const found: Segment[] = []
  let end = 0
  for (const match of source.matchAll(/\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^()\s]+)\)|https?:\/\/[^\s<>()[\]"']*[^\s<>()[\]"'.,;:!?]/g)) {
    if (match.index > end) found.push({ text: source.slice(end, match.index) })
    if (match[1]) found.push({ text: match[1], strong: true })
    else {
      const href = safeLink(match[3] ?? match[0], origin)
      // A label that looks like an address must not hide a different destination.
      const posing = match[2] && href && /^\s*(?:https?:|www\.|[\w-]+(?:\.[\w-]+)+(?:[/:]|\s*$))/i.test(match[2])
      found.push({ text: posing ? href : match[2] ?? match[0], href })
    }
    end = match.index + match[0].length
  }
  if (end < source.length) found.push({ text: source.slice(end) })
  return found
}

/** Prewritten answers for when the AI cannot be reached. */
export function fixedReply(question: string): { message: string; links: ChatLink[] } {
  const q = question.toLowerCase()
  if (/book|call|meeting|schedule/.test(q)) return { message: 'You can choose a time on the Contact page and review the request before sending it.', links: [{ href: '/contact?tab=booking', label: 'Choose a time' }] }
  if (/contact|hire|email|reach/.test(q)) return { message: 'The Contact page has a message form and a booking form.', links: [{ href: '/contact', label: 'Open Contact' }] }
  if (/iot|sensor|mqtt|hardware/.test(q)) return { message: 'Open Work and choose the IoT category to see the sensor systems.', links: [{ href: '/projects', label: 'Open Work' }] }
  if (/experience|work|company|job|role/.test(q)) return { message: 'Naufal’s work history is on About, in the My journey timeline.', links: [{ href: '/about', label: 'Open About' }] }
  if (/publication|article|writing/.test(q)) return { message: 'The Publications shelf links to Naufal’s engineering notes and external writing.', links: [{ href: '/publications', label: 'Open Publications' }] }
  return {
    message: 'These pages cover most questions about Naufal.',
    links: [{ href: '/projects', label: 'See projects' }, { href: '/about', label: 'Read about Naufal' }, { href: '/contact', label: 'Contact Naufal' }],
  }
}
