import type { BookingAvailability, BookingSlotItem } from '@naufalrf/contracts'

const jakarta = { timeZone: 'Asia/Jakarta' }
const dates = {
  full: new Intl.DateTimeFormat('en-GB', { ...jakarta, dateStyle: 'full' }),
  weekday: new Intl.DateTimeFormat('en-GB', { ...jakarta, weekday: 'short' }),
  day: new Intl.DateTimeFormat('en-GB', { ...jakarta, day: 'numeric', month: 'short' }),
}

export function dateLabel(day: string, mode: keyof typeof dates = 'full') {
  return dates[mode].format(new Date(day + 'T00:00:00+07:00'))
}

export function slotLabel(slot: BookingSlotItem) {
  const overnight = slot.endTime < slot.startTime ? ' next day' : ''
  return `${slot.startTime}–${slot.endTime}${overnight} WIB · ${slot.duration} min`
}

export function startsAt(slot: BookingSlotItem) {
  return Date.parse(`${slot.date}T${slot.startTime}:00+07:00`)
}

export function endTime(time: string, duration: number) {
  const [hours, minutes] = time.split(':').map(Number)
  const end = (hours * 60 + minutes + duration) % 1440
  return [Math.floor(end / 60), end % 60].map(part => String(part).padStart(2, '0')).join(':')
}

// The same ID can refer to a rescheduled slot. Require a new choice if any time changed.
export function reconcileAvailability(
  map: BookingAvailability,
  selected: BookingSlotItem | null,
  now = Date.now(),
) {
  const days: BookingAvailability = {}
  let retained: BookingSlotItem | null = null
  let expires = Infinity
  for (const date of Object.keys(map).sort()) {
    const future = map[date].filter(slot => startsAt(slot) > now)
    if (!future.length) continue
    days[date] = future.sort((a, b) => a.startTime.localeCompare(b.startTime))
    expires = Math.min(expires, startsAt(future[0]))
    if (selected?.date === date) {
      retained = future.find(slot =>
        slot.id === selected.id && slot.startTime === selected.startTime &&
        slot.endTime === selected.endTime && slot.duration === selected.duration
      ) ?? null
    }
  }
  return { days, retained, expires, conflict: Boolean(selected && !retained) }
}
