import { getBrowserTimezone } from './submission-context'
import { trackConversion } from './analytics'
import { playSound } from '@/features/sound'
import type { ApiEnvelope } from '@naufalrf/contracts'

type Field = HTMLInputElement | HTMLTextAreaElement

function clearError(field: Field) {
  field.setCustomValidity('')
  const id = field.id + '-issue'
  document.getElementById(id)?.remove()
  const rest = field.getAttribute('aria-describedby')?.split(' ').filter(token => token !== id)
  if (rest?.length) field.setAttribute('aria-describedby', rest.join(' '))
  else field.removeAttribute('aria-describedby')
  field.removeAttribute('aria-invalid')
}

function mark(field: Field, message: string) {
  clearError(field)
  field.setCustomValidity(message)
  field.setAttribute('aria-invalid', 'true')
  const hint = document.createElement('span')
  hint.id = field.id + '-issue'
  hint.className = 'field-issue'
  hint.textContent = message
  field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '))
  field.after(hint)
}

export function validateFields(form: HTMLFormElement, signal: AbortSignal) {
  const fields = Array.from(form.querySelectorAll<Field>('input[name],textarea[name]'))
  for (const field of fields) {
    field.addEventListener('input', () => clearError(field), { signal })
  }
  form.noValidate = true
  return function validate(rejected: string[] = []) {
    for (const field of fields) {
      clearError(field)
      const value = field.value.trim()
      const min = Math.max(1, field.minLength)
      if (rejected.includes(field.name)) mark(field, 'Please check this field.')
      else if (field.required && !value) mark(field, 'Please fill in this field.')
      else if (value && value.length < min) mark(field, `Enter at least ${min} characters.`)
      else if (field.maxLength > 0 && value.length > field.maxLength)
        mark(field, `Use at most ${field.maxLength} characters.`)
      else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        mark(field, 'Enter a complete email address.')
      else if (!field.validity.valid) mark(field, field.validationMessage)
    }
    return form.reportValidity()
  }
}

export function draft(form: HTMLFormElement) {
  const data: Record<string, string> = {}
  for (const [name, value] of new FormData(form)) {
    if (typeof value === 'string' && value.trim()) data[name] = value.trim()
  }
  return data
}

// Session storage can be blocked or full. Losing a saved value must never break a form.
export function recall(key: string) {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

export function remember(key: string, value: unknown) {
  try {
    if (value === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The form still works, only without a saved copy.
  }
}

/** Keeps a draft in this tab until the form is reset. Call before Turnstile adds anything to the form. */
export function keepDraft(form: HTMLFormElement, key: string, signal: AbortSignal) {
  const fields = Array.from(form.querySelectorAll<Field>('input[name],textarea[name]'))
  const saved = recall(key)
  for (const field of fields) {
    const value = saved?.[field.name]
    if (!field.value && typeof value === 'string') field.value = value
  }
  form.addEventListener('input', () => {
    const written = fields.filter(field => field.value)
    remember(key, written.length ? Object.fromEntries(written.map(field => [field.name, field.value])) : null)
  }, { signal })
  form.addEventListener('reset', () => remember(key, null), { signal })
}

export type Action = 'contact' | 'booking' | 'guestbook'

export async function send<T>(action: Action, fields: Record<string, string>, turnstileToken: string, signal: AbortSignal) {
  let status = 0
  let body: ApiEnvelope<T> | null = null
  try {
    const response = await fetch(action === 'booking' ? '/api/bookings' : '/api/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, turnstileToken, timezone: getBrowserTimezone() }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
      redirect: 'error',
    })
    status = response.status
    body = await response.json()
  } catch {
    // An interrupted write might have reached Admin. Never replay it automatically.
  }
  return { status, body }
}

export function acknowledge(action: Action) {
  playSound('confirm')
  trackConversion(action, 'success')
}

export function failureMessage(status: number, code?: string) {
  if (status === 429) return 'Please wait a few minutes before trying again.'
  if (code?.startsWith('TURNSTILE_')) return 'Please verify again. Your draft is still here.'
  if (status === 400) return 'Check your details before trying again.'
  if (status === 403) return 'This page can’t accept submissions right now.'
  if (status === 413) return 'That’s too long to send. Shorten it and try again.'
  if (status >= 400 && status < 500) return 'This wasn’t sent. Refresh the page and try again.'
  return 'I couldn’t confirm the result. It may have arrived, so check with me before sending it again.'
}

/** True when a write may have gone through although no usable answer came back. */
export function isUnconfirmed(status: number, code?: string) {
  return !code?.startsWith('TURNSTILE_') && (status < 400 || status >= 500)
}
