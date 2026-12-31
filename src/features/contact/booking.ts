import type { BookingAvailability, BookingResult, BookingSlotItem } from '@naufalrf/contracts'
import { required } from '@/lib/dom'
import { acknowledge, send } from '@/lib/forms'
import { playSound } from '@/features/sound'
import { reviewPanel } from './review'
import { dateLabel, endTime, reconcileAvailability, slotLabel } from './slots'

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
}
type Step = 'date' | 'time' | 'details' | 'review' | 'pending' | 'confirmed'
const information = {
  loading: ['Checking available times', 'Looking for upcoming calls in Jakarta time.'],
  empty: ['No open times', 'Send me a few times that suit you, along with your time zone.'],
  error: ['I couldn’t load the calendar', 'Try again or write to me instead. Any details you entered are still here.'],
}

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
  const next = required<HTMLButtonElement>(slots, '[type=submit]')
  let schedule: BookingAvailability = {}
  let day = ''
  let slot: BookingSlotItem | null = null
  let step: Step = 'date'
  let active = false
  let sending = false
  let read: AbortController | undefined
  let timer: number | undefined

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
    if (stage === 'loading' || stage === 'empty' || stage === 'error') {
      const [heading, hint] = information[stage]
      required(info, 'h2').textContent = heading
      required(info, 'p').textContent = hint
      required(info, '.actions').hidden = stage === 'loading'
      retry.textContent = stage === 'empty' ? 'Check again' : 'Try again'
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

  function lostTime() {
    conflict.textContent = 'That time is no longer available. Choose another time. Your details are still here.'
    conflict.hidden = false
    review.hide()
    day = ''
    slot = null
    step = 'date'
  }

  function reconcile(map: BookingAvailability, focus = false) {
    clearTimeout(timer)
    const result = reconcileAvailability(map, slot)
    schedule = result.days
    slot = result.retained
    if (result.conflict) lostTime()
    if (!schedule[day]) {
      day = ''
      step = 'date'
    }
    options()
    draw(Object.keys(schedule).length ? step : 'empty',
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
        step === 'pending' || step === 'confirmed') return false
    const controller = read = new AbortController()
    draw('loading')
    try {
      const response = await fetch('/api/bookings/available?days=21', {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        cache: 'no-store', redirect: 'error',
      })
      const result = await response.json()
      if (!response.ok || !result?.success || !result.data) throw new Error('Calendar unavailable')
      if (read !== controller) return false
      const retained = reconcile(result.data, focus)
      if (!finalCheck && step === 'review') review.activate(true)
      return retained
    } catch {
      if (read === controller) draw('error', focus)
      return false
    } finally {
      if (read === controller) read = undefined
    }
  }

  slots.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest('button')
    if (!button || read) return
    if ('day' in button.dataset && schedule[button.value]) {
      if (day !== button.value) slot = null
      day = button.value
      conflict.hidden = true
      step = 'time'
      reconcile(schedule, true)
    } else if ('hour' in button.dataset) {
      slot = schedule[day]?.[Number(button.dataset.hour)] ?? null
      if (slot && reconcile(schedule)) required(times, '[aria-pressed=true]').focus()
    } else if ('days' in button.dataset) draw('date', true)
  }, { signal })
  slots.addEventListener('submit', event => {
    event.preventDefault()
    if (!read && slot && reconcile(schedule)) draw('details', true)
  }, { signal })
  required(request, '[data-return]').addEventListener('click', () => draw('time', true), { signal })
  request.addEventListener('submit', event => {
    event.preventDefault()
    if (read || request.hidden || !slot || !review.validate() || !reconcile(schedule)) return
    draw('review')
    review.show(when(slot))
  }, { signal })

  review.change.addEventListener('click', () => {
    review.hide()
    draw('details', true)
  }, { signal })
  review.confirm.addEventListener('click', async () => {
    if (!slot || sending || read) return
    const challenge = review.begin()
    if (!challenge) return
    // Recheck the selected slot before sending. Only Admin can claim it atomically.
    if (!await refresh(false, true) || !slot || !active || signal.aborted) {
      review.end()
      return
    }
    sending = true
    clearTimeout(timer)
    indicate('Sending')
    const { status, body } = await send<BookingResult>('booking', { ...challenge.data, slotId: slot.id }, challenge.turnstileToken, signal)
    sending = false
    if (signal.aborted) return
    if (status === 409 || status === 404) {
      review.end()
      lostTime()
      playSound('alert')
      await refresh(true)
      return
    }
    const result = body?.success && body.data
    if (status !== 200 || !result || !result.id || !['PENDING', 'CONFIRMED'].includes(result.status)) {
      indicate('Check request')
      review.reject(status, body)
      reconcile(schedule)
      return
    }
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
  retry.addEventListener('click', () => void refresh(true), { signal })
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
