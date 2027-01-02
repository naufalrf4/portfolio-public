import { trackConversion } from '@/lib/analytics'
import { post } from './client'
import { fixedReply, readConfirmation, readReply, segments, type ChatLink, type PendingAction, type SlotOption } from './protocol'

// Slightly longer than the proxy's own limits, so its answer arrives first.
const chatLimit = 65_000
const confirmLimit = 35_000
const contact: ChatLink = { href: '/contact', label: 'Open Contact' }

interface View {
  dialog: HTMLDialogElement
  transcript: HTMLElement
  form: HTMLFormElement
  input: HTMLInputElement
  clear: HTMLButtonElement
  status: HTMLElement
}

// Each page renders its own dialog while this module lives for the whole visit.
// The conversation stays in memory only and moves into the current dialog.
let view: View | undefined
const rows: HTMLElement[] = []
let sessionId: string | undefined
let slot: SlotOption | undefined
let choices: HTMLElement | undefined
let request: AbortController | undefined
let busy = false
let deciding = false
let tracked = false
let installed = false

const launcher = () => document.querySelector<HTMLButtonElement>('#ask')

function link({ href, label }: ChatLink) {
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.textContent = label
  if (/^https?:/.test(href)) { anchor.target = '_blank'; anchor.rel = 'noopener noreferrer nofollow' }
  return anchor
}

function control(label: string, press: () => void, style = 'btn outline') {
  const node = document.createElement('button')
  node.type = 'button'
  node.className = style
  node.textContent = label
  node.disabled = busy
  node.addEventListener('click', press)
  return node
}

function paragraph(value: string) {
  const node = document.createElement('p')
  for (const part of segments(value, location.origin)) {
    if (part.href) node.append(link({ href: part.href, label: part.text }))
    else if (part.strong) { const strong = document.createElement('strong'); strong.textContent = part.text; node.append(strong) }
    else node.append(part.text)
  }
  return node
}

function reveal(row: HTMLElement) {
  const transcript = view?.transcript
  if (!transcript) return
  // Start of the new message, so a long answer is read from its first line.
  const top = transcript.scrollTop + row.getBoundingClientRect().top - transcript.getBoundingClientRect().top - 12
  transcript.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

function syncClear() {
  if (!view) return
  view.clear.hidden = !rows.length
  // A sent request must still be able to show its result.
  view.clear.disabled = deciding
}

function say(text: string, { visitor = false, links = [] as ChatLink[], extra = [] as HTMLElement[] } = {}) {
  const row = document.createElement('div')
  row.className = `message ${visitor ? 'visitor' : 'reply'}`
  if (visitor) { const plain = document.createElement('p'); plain.textContent = text; row.append(plain) }
  else row.append(paragraph(text))
  for (const item of links) { const anchor = link(item); anchor.className = 'line-link'; row.append(anchor) }
  row.append(...extra)
  rows.push(row)
  view?.transcript.append(row)
  syncClear()
  reveal(row)
  return row
}

function drop(row: HTMLElement | undefined) {
  if (!row) return
  row.remove()
  const index = rows.indexOf(row)
  if (index >= 0) rows.splice(index, 1)
  syncClear()
}

function options(buttons: HTMLElement[]) {
  const group = document.createElement('div')
  group.className = 'confirmation'
  group.append(...buttons)
  return group
}

function setBusy(value: boolean) {
  busy = value
  if (!view) return
  // The pressed button is about to be disabled or removed, so keep focus here.
  if (value && document.activeElement instanceof HTMLButtonElement && view.dialog.contains(document.activeElement))
    view.transcript.focus({ preventScroll: true })
  view.dialog.querySelectorAll<HTMLButtonElement>('.ask-starters button, .compose button, .transcript button')
    .forEach((button) => { button.disabled = value })
}

function pending(text: string, later: string) {
  const row = say(text)
  row.dataset.pending = ''
  const timer = window.setTimeout(() => row.querySelector('p')?.replaceChildren(later), 10_000)
  return () => { window.clearTimeout(timer); drop(row) }
}

// The service names fields and slots by ID. Visitors only see the time they chose.
const readable = (text: string) => {
  const named = text.replace(/\bslotId\b/g, 'a time')
  return slot ? named.replaceAll(slot.id, slot.label) : named
}

function actionControls(action: PendingAction) {
  if (!action.missing.length) {
    const summary = document.createElement('p')
    summary.className = 'pending'
    summary.textContent = readable(action.description)
    choices = options([
      control('Confirm', () => void decide(action, true), 'btn'),
      control('Cancel', () => void decide(action, false)),
    ])
    return [summary, choices]
  }
  if (!action.missing.includes('slotId')) return []
  if (!action.slots.length) {
    const none = document.createElement('p')
    none.className = 'pending'
    none.append('I have no open times to show here. ', link({ href: '/contact?tab=booking', label: 'Check the booking page' }), '.')
    return [none]
  }
  choices = options(action.slots.map((option) => control(option.label, () => { slot = option; void ask(option.id, option.label) })))
  choices.setAttribute('role', 'group')
  choices.setAttribute('aria-label', 'Open times')
  return [choices]
}

// A question that got no answer, so that trying again does not repeat it.
let unanswered: { message: string; rows: HTMLElement[] } | undefined

async function ask(message: string, label = message) {
  if (busy || !view) return
  if (unanswered?.message === message) unanswered.rows.forEach(drop)
  else unanswered?.rows[1]?.querySelector('.confirmation')?.remove()
  unanswered = undefined
  view.status.textContent = ''
  const question = say(label, { visitor: true })
  if (view.input.value.trim() === message) view.input.value = ''
  setBusy(true)
  const done = pending('Working on an answer…', 'Still working on it. This can take up to a minute.')
  const current = request = new AbortController()
  const restore = () => { if (view && !view.input.value && label === message) view.input.value = message }
  try {
    const result = await post('chat', { sessionId, message }, chatLimit, current.signal)
    done()
    const reply = result.ok ? readReply(result.body, location.origin) : undefined
    if (reply) {
      sessionId = reply.sessionId
      choices?.remove()
      choices = undefined
      say(readable(reply.message), { links: reply.links, extra: reply.action ? actionControls(reply.action) : [] })
      if (!tracked) { tracked = true; trackConversion('chat', 'success') }
      return
    }
    const reason = result.ok ? 'unavailable' : result.reason
    restore()
    if (reason === 'rejected' || reason === 'expired') {
      unanswered = { message, rows: [question, say('I couldn’t send that question. Try a shorter or simpler one.')] }
      return
    }
    const again = options([control('Try again', () => void ask(message, label))])
    if (reason === 'limited') {
      unanswered = { message, rows: [question, say('That’s a lot of questions in a short time. Wait a minute, then try again.', { extra: [again] })] }
      return
    }
    const fixed = fixedReply(label === message ? label : 'booking')
    unanswered = {
      message,
      rows: [question, say(
        `${reason === 'timeout' ? 'The AI took too long to answer.' : 'The AI can’t answer right now.'} This is a fixed reply, not an AI answer.\n\n${fixed.message}`,
        { links: fixed.links, extra: [again] },
      )],
    }
  } catch {
    // Closed or left before the answer came back: keep the question as a draft.
    done()
    drop(question)
    if (current.signal.reason !== cleared) restore()
  } finally {
    if (request === current) { request = undefined; setBusy(false) }
  }
}

const cleared = 'cleared'

/** Forgets the conversation here. Without its session ID the next question starts a new one. */
function clearChat() {
  if (!view || deciding) return
  request?.abort(cleared)
  rows.splice(0).forEach((row) => row.remove())
  sessionId = slot = choices = unanswered = undefined
  view.input.value = ''
  view.status.textContent = 'Conversation cleared.'
  view.transcript.scrollTop = 0
  // The button hides itself, so keep focus in the dialog.
  view.transcript.focus({ preventScroll: true })
  syncClear()
}

const sent: Record<string, string> = {
  create_booking: 'Your booking request was sent. Naufal still has to confirm the time.',
  send_message: 'Your message was sent.',
  submit_guestbook: 'Your guestbook note was posted.',
}

async function decide(action: PendingAction, confirm: boolean) {
  if (busy) return
  deciding = true
  setBusy(true)
  const done = pending(confirm ? 'Sending…' : 'Cancelling…', 'Still waiting for a result.')
  // Never aborted: stopping here would hide whether the request went through.
  const result = await post('chat/confirm', { sessionId: action.sessionId, actionId: action.actionId, confirm }, confirmLimit)
  deciding = false
  done()
  setBusy(false)
  if (!result.ok && result.reason === 'limited') {
    say(confirm
      ? 'Too many attempts in a short time. Nothing was sent. Wait a minute, then press Confirm again.'
      : 'Too many attempts in a short time. Nothing is sent unless you press Confirm.')
    return
  }
  choices?.remove()
  choices = undefined
  slot = undefined
  const reply = result.ok ? readConfirmation(result.body) : undefined
  if (!confirm) say(reply?.success ? 'Cancelled. Nothing was sent.' : 'I couldn’t record the cancellation, but nothing is sent without your confirmation.')
  else if (reply?.success) say(sent[action.tool])
  else if (reply) say(`That didn’t go through. ${reply.message}`, { links: [contact] })
  else if (!result.ok && (result.reason === 'expired' || result.reason === 'rejected')) say('That request is no longer available, so nothing was sent. Ask again to start a new one.')
  else say('I couldn’t check the result. It may have gone through, so contact Naufal before sending it again.', { links: [contact] })
}

function bindLauncher() {
  // The launcher persists across route swaps, so it is bound once and finds
  // the live dialog on click.
  const button = launcher()
  if (!button || button.dataset.interactionBound) return
  button.dataset.interactionBound = 'true'
  button.addEventListener('click', () => {
    if (!view?.dialog.isConnected) return
    if (!view.dialog.open) view.dialog.showModal()
    button.setAttribute('aria-expanded', 'true')
    view.input.focus()
  })
}

export function mountAssistant() {
  if (!installed) {
    installed = true
    // Before page-load, which waits for every script of the destination.
    document.addEventListener('astro:after-swap', () => { request?.abort(); mountAssistant() })
  }
  const dialog = document.querySelector<HTMLDialogElement>('#assistant')
  const transcript = dialog?.querySelector<HTMLElement>('.transcript')
  const form = dialog?.querySelector<HTMLFormElement>('.compose')
  const input = form?.querySelector<HTMLInputElement>('#question')
  const clear = dialog?.querySelector<HTMLButtonElement>('[data-clear-chat]')
  const status = dialog?.querySelector<HTMLElement>('[role="status"]')
  if (dialog && transcript && form && input && clear && status && view?.dialog !== dialog) {
    view = { dialog, transcript, form, input, clear, status }
    transcript.append(...rows)
    syncClear()
    clear.addEventListener('click', clearChat)
    setBusy(busy)
    launcher()?.setAttribute('aria-expanded', 'false')
    const close = () => { if (dialog.open) dialog.close() }
    dialog.querySelector('[data-close-assistant]')?.addEventListener('click', close)
    dialog.addEventListener('click', (event) => { if (event.target === dialog) close() })
    dialog.addEventListener('close', () => {
      request?.abort()
      launcher()?.setAttribute('aria-expanded', 'false')
      launcher()?.focus({ preventScroll: true })
    })
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      const question = input.value.trim()
      if (question) void ask(question)
    })
    dialog.querySelectorAll<HTMLButtonElement>('.ask-starters button').forEach((button) =>
      button.addEventListener('click', () => void ask(button.textContent?.trim() || '')))
  }
  bindLauncher()
}
