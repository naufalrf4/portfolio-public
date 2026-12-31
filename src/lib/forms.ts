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
  return 'I couldn’t verify the result. Check with me before trying again.'
}
