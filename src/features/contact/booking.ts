import type { BookingAvailability, BookingResult, BookingSlotItem } from '@naufalrf/contracts'
import { required } from '@/lib/dom'
import { acknowledge, isUnconfirmed, keepDraft, recall, remember, send } from '@/lib/forms'
import { playSound } from '@/features/sound'
import { reviewPanel } from './review'
import { dateLabel, endTime, reconcileAvailability, slotLabel, startsAt } from './slots'

const labels = {
  loading: 'Checking times',
  empty: 'No open times',
  error: 'Try again',
  date: 'Choose a date',
  time: 'Choose a time',
  details: 'Your details',
  review: 'Review request',
  pending: 'Request pending',
  confirmed: 'Call confirmed',
  unconfirmed: 'Check request',
}
type Step = 'date' | 'time' | 'details' | 'review' | 'pending' | 'confirmed'
const information = {
  loading: ['Checking available times', 'Looking for upcoming calls in Jakarta time.'],
  empty: ['No open times', 'Send me a few times that suit you, along with your time zone.'],
  error: ['I couldn’t load the calendar', 'Try again or write to me instead. Any details you entered are still here.'],
  unconfirmed: ['Your last request isn’t confirmed', ''],
}
const heldKey = 'nau:booking:unconfirmed'

function option(text: string, detail: string, selected: boolean) {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-pressed', String(selected))
  const label = document.createElement('b')
  label.textContent = detail
  button.append(text, label)
  return button
}

function when(slot: BookingSlotItem) {
  return dateLabel(slot.date) + ' · ' + slotLabel(slot)
}

// A request whose answer never arrived. It may hold this slot, so it is remembered for the tab.
function readHeld(): BookingSlotItem | null {
  const value = recall(heldKey)
  return typeof value?.id === 'string' && startsAt(value) > Date.now() ? value : null
}

export function mountBooking(panel: HTMLElement, signal: AbortSignal, indicate: (text: string) => void) {
  const calendar = required(panel, '#calendar')
  const info = required(calendar, '.calendar-info')
  const track = required(calendar, '.booking-steps')
  const slots = required<HTMLFormElement>(calendar, '#slots')
  const request = required<HTMLFormElement>(calendar, '#request')
  const receipt = required(calendar, '.receipt')
  const conflict = required(calendar, '[data-conflict]')
  const days = required(calendar, '.days')
  const times = required(calendar, '.times')
  const retry = required(calendar, '[data-retry]')
  const review = reviewPanel(panel, request, signal)
  keepDraft(request, 'nau:draft:booking', signal)
  const next = required<HTMLButtonElement>(slots, '[type=submit]')
  let schedule: BookingAvailability = {}
  let day = ''
  let slot: BookingSlotItem | null = null
  let step: Step = 'date'
  let active = false
  let sending = false
  let lost = false
  let held = readHeld()
  // Show the unconfirmed request before offering times, until the visitor chooses to go on.
  let warn = Boolean(held)
  let read: AbortController | undefined
  let timer: number | undefined

  function hold(value: BookingSlotItem | null) {
    held = value
    remember(heldKey, value)
  }

  function announce(stage: keyof typeof labels) {
    const notes: string[] = []
    if (lost) notes.push('That time is no longer available. Choose another time. Your details are still here.')
    if (held && held.id !== slot?.id)
      notes.push(`I couldn’t confirm your request for ${when(held)}. It may already have been received, and booking again sends a second request.`)
    const text = notes.join(' ')
    if (conflict.textContent !== text) conflict.textContent = text
    conflict.hidden = !text || ['loading', 'unconfirmed', 'pending', 'confirmed'].includes(stage)
  }

  function draw(stage: keyof typeof labels, focus = false) {
    calendar.dataset.stage = stage
    indicate(labels[stage])
    info.hidden = !Object.hasOwn(information, stage)
    track.hidden = !info.hidden
    slots.hidden = stage !== 'date' && stage !== 'time'
    required(slots, '.day-picker').hidden = stage !== 'date'
    required(slots, '.time-picker').hidden = stage !== 'time'
    request.hidden = stage !== 'details'
    receipt.hidden = !['review', 'pending', 'confirmed'].includes(stage)
    announce(stage)
    if (stage === 'loading' || stage === 'empty' || stage === 'error' || stage === 'unconfirmed') {
      const [heading, hint] = information[stage]
      required(info, 'h2').textContent = heading
      required(info, 'p').textContent = stage === 'unconfirmed' && held ? heldHint(held) : hint
      required(info, '.actions').hidden = stage === 'loading'
      retry.textContent = stage === 'unconfirmed' ? 'Choose a time anyway' : stage === 'empty' ? 'Check again' : 'Try again'
    } else {
      step = stage
      const current = ['date', 'time', 'details', 'review', 'finish'].indexOf(
        stage === 'confirmed' || stage === 'pending' ? 'finish' : stage)
      Array.from(track.children).forEach((el, i) => {
        if (i === current) el.setAttribute('aria-current', 'step')
        else el.removeAttribute('aria-current')
        el.classList.toggle('past', i < current)
      })
      if (stage === 'details' && slot) required(request, '.review-slot').textContent = when(slot)
      if (stage === 'time') required(slots, '.chosen-day').textContent = dateLabel(day) + ' · WIB'
      next.disabled = !slot
    }
    if (!focus || !active) return
    if (!info.hidden) required(info, 'h2').focus()
    else if (!request.hidden) required(request, '[name=name]').focus()
    else if (!receipt.hidden) receipt.focus()
    else required(slots, stage === 'date' ? '.day-picker h2' : '.time-picker h2').focus()
  }

  function heldHint(request: BookingSlotItem) {
    const open = schedule[request.date]?.some(item => item.id === request.id)
    return `I couldn’t confirm your request for ${when(request)}. ` + (open
      ? 'That time still shows as open, so it may not have arrived. You can request it again.'
      : 'It may already have been received. Check with me before you book another time.')
  }

  function options() {
    days.replaceChildren(...Object.keys(schedule).map((key, i) => {
      const button = option(dateLabel(key, 'weekday'), dateLabel(key, 'day'), day === key)
      button.value = key
      button.dataset.day = String(i)
      button.setAttribute('aria-label', dateLabel(key))
      return button
    }))
    times.replaceChildren(...(schedule[day] ?? []).map((item, i) => {
      const button = option(item.startTime + '–' + item.endTime, item.duration + ' min', slot === item)
      button.dataset.hour = String(i)
      return button
    }))
    required(slots, '.selection').textContent = slot ? when(slot) : ''
  }

  function lostTime(taken: BookingSlotItem | null) {
    // The visitor's own unconfirmed request may be what took this slot.
    if (held && held.id === taken?.id) warn = true
    else lost = true
    review.hide()
    day = ''
    slot = null
    step = 'date'
  }

  function reconcile(map: BookingAvailability, focus = false) {
    clearTimeout(timer)
    const selected = slot
    const result = reconcileAvailability(map, selected)
    schedule = result.days
    slot = result.retained
    if (result.conflict) lostTime(selected)
    if (!schedule[day]) {
      day = ''
      step = 'date'
    }
    options()
    draw(warn && !slot ? 'unconfirmed' : Object.keys(schedule).length ? step : 'empty',
      focus || (result.conflict && calendar.contains(document.activeElement)))
    if (Number.isFinite(result.expires)) {
      const delay = Math.min(2_147_483_647, Math.max(0, result.expires - Date.now()))
      timer = window.setTimeout(() => reconcile(schedule), delay)
    }
    return !result.conflict
  }

  function cancelRead() {
    clearTimeout(timer)
    read?.abort()
    read = undefined
  }

  async function refresh(focus = false, finalCheck = false) {
    cancelRead()
    if (!active || signal.aborted || document.hidden || sending ||
        step === 'pending' || step === 'confirmed') return 'stopped'
    const controller = read = new AbortController()
    // Half-filled details stay on screen, with their focus, while the calendar updates.
    const quiet = Boolean(slot) && (step === 'details' || step === 'review')
    if (!quiet) {
      focus ||= calendar.contains(document.activeElement)
      draw('loading')
    }
    let outcome: 'open' | 'lost' | 'failed'
    try {
      const response = await fetch('/api/bookings/available?days=21', {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        cache: 'no-store', redirect: 'error',
      })
      const result = await response.json()
      if (!response.ok || !result?.success || !result.data) throw new Error('Calendar unavailable')
      if (read !== controller) return 'stopped'
      outcome = reconcile(result.data, focus) ? 'open' : 'lost'
    } catch {
      if (read !== controller) return 'stopped'
      outcome = 'failed'
      // A quiet failure can wait: the time is checked again before anything is sent.
      if (!quiet) draw('error', focus)
      else if (!reconcile(schedule)) outcome = 'lost'
    } finally {
      if (read === controller) read = undefined
    }
    if (!finalCheck && step === 'review') review.activate(true)
    return outcome
  }

  slots.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest('button')
    if (!button) return
    if ('day' in button.dataset && schedule[button.value]) {
      if (day !== button.value) slot = null
      day = button.value
      lost = false
      step = 'time'
      reconcile(schedule, true)
    } else if ('hour' in button.dataset) {
      slot = schedule[day]?.[Number(button.dataset.hour)] ?? null
      if (slot && reconcile(schedule)) required(times, '[aria-pressed=true]').focus()
    } else if ('days' in button.dataset) draw('date', true)
  }, { signal })
  slots.addEventListener('submit', event => {
    event.preventDefault()
    if (slot && reconcile(schedule)) draw('details', true)
  }, { signal })
  required(request, '[data-return]').addEventListener('click', () => draw('time', true), { signal })
  request.addEventListener('submit', event => {
    event.preventDefault()
    if (request.hidden || !slot || !review.validate() || !reconcile(schedule)) return
    draw('review')
    review.show(when(slot))
  }, { signal })

  review.change.addEventListener('click', () => {
    review.hide()
    draw('details', true)
  }, { signal })
  review.confirm.addEventListener('click', async () => {
    if (!slot || sending) return
    const challenge = review.begin()
    if (!challenge) return
    // Recheck the selected slot before sending. Only Admin can claim it atomically.
    const check = await refresh(false, true)
    if (signal.aborted) return
    if (check === 'failed') {
      review.fail('I couldn’t check that this time is still open, so nothing was sent. Please try again.')
      return
    }
    if (check !== 'open' || !slot || !active) {
      review.end()
      return
    }
    const earlier = held
    // Recorded before sending, so a reload or a closed connection cannot lose it.
    hold(slot)
    sending = true
    clearTimeout(timer)
    indicate('Sending')
    const { status, body } = await send<BookingResult>('booking', { ...challenge.data, slotId: slot.id }, challenge.turnstileToken, signal)
    sending = false
    if (signal.aborted) return
    if (!isUnconfirmed(status, body?.success === false ? body.error.code : undefined)) hold(earlier)
    if (status === 409 || status === 404) {
      review.end()
      lostTime(slot)
      playSound('alert')
      await refresh(true)
      return
    }
    const result = body?.success && body.data
    if (status !== 200 || !result || !result.id || !['PENDING', 'CONFIRMED'].includes(result.status)) {
      review.end()
      if (reconcile(schedule)) {
        indicate('Check request')
        review.reject(status, body)
      }
      return
    }
    hold(null)
    const pending = result.status === 'PENDING'
    const time = when({
      id: slot.id, date: result.date, startTime: result.time,
      endTime: endTime(result.time, result.duration), duration: result.duration,
    })
    draw(pending ? 'pending' : 'confirmed')
    review.complete(pending ? 'Request pending' : 'Call confirmed',
      pending ? 'I’ll confirm the time before the call is booked.' : 'Your call is booked for the time shown here.', time)
    acknowledge('booking')
  }, { signal })
  review.reset.addEventListener('click', () => {
    day = ''
    slot = null
    step = 'date'
    review.hide()
    void refresh(true)
  }, { signal })
  retry.addEventListener('click', () => {
    if (calendar.dataset.stage !== 'unconfirmed') return void refresh(true)
    warn = false
    reconcile(schedule, true)
  }, { signal })
  signal.addEventListener('abort', cancelRead, { once: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelRead()
    else if (active) void refresh()
  }, { signal })

  return (selected: boolean) => {
    if (selected === active) return
    active = selected
    if (active) void refresh()
    else {
      review.activate(false)
      cancelRead()
    }
  }
}
