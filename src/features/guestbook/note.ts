const postedAt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function noteDate(createdAt?: string) {
  const date = Date.parse(createdAt ?? '')
  return Number.isFinite(date)
    ? { iso: new Date(date).toISOString(), label: postedAt.format(date) }
    : null
}

export function visitorName(name?: string | null) {
  return name?.trim() || 'Visitor'
}

export function initial(name: string) {
  return [...visitorName(name)][0].toUpperCase()
}
