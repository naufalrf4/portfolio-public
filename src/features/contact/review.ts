import { required } from '@/lib/dom'
import { draft, failureMessage, validateFields } from '@/lib/forms'
import { verification } from '@/lib/turnstile'
import { playSound } from '@/features/sound'
import type { ApiEnvelope } from '@naufalrf/contracts'

const labels: Record<string, string> = {
  name: 'Name', email: 'Email', subject: 'Subject', message: 'Message',
  phone: 'Phone', notes: 'Discussion',
}

export function reviewPanel(panel: HTMLElement, form: HTMLFormElement, signal: AbortSignal) {
  const receipt = required(panel, '.receipt')
  const confirm = required<HTMLButtonElement>(receipt, '[data-try]')
  const change = required<HTMLButtonElement>(receipt, '[data-change]')
  const reset = required<HTMLButtonElement>(receipt, '[data-reset]')
  const actions = required(receipt, '.actions')
  const summary = required(receipt, 'dl')
  const error = required(receipt, '[role=alert]')
  const stamp = required(receipt, '.response-stamp')
  const title = required(receipt, 'h2')
  const copy = required(receipt, '[data-receipt-copy]')
  const schedule = receipt.querySelector('.review-slot')
  const initialTitle = title.textContent
  const initialCopy = copy.textContent
  const challenge = verification(receipt, confirm, signal)
  const validate = validateFields(form, signal)
  let data: Record<string, string> = {}

  function show(when?: string) {
    data = draft(form)
    summary.replaceChildren()
    for (const [key, value] of Object.entries(data)) {
      const term = document.createElement('dt')
      const detail = document.createElement('dd')
      term.textContent = labels[key]
      detail.textContent = value
      summary.append(term, detail)
    }
    title.textContent = initialTitle
    copy.textContent = initialCopy
    if (schedule) schedule.textContent = when ?? ''
    summary.hidden = actions.hidden = false
    stamp.hidden = reset.hidden = error.hidden = true
    form.hidden = true
    receipt.hidden = false
    receipt.focus()
    void challenge.start()
  }

  function hide() {
    challenge.clear()
    data = {}
    summary.replaceChildren()
    receipt.hidden = true
  }

  function begin() {
    const turnstileToken = challenge.take()
    if (!turnstileToken) return
    change.disabled = true
    error.hidden = true
    receipt.setAttribute('aria-busy', 'true')
    return { data, turnstileToken }
  }

  function end() {
    change.disabled = false
    receipt.removeAttribute('aria-busy')
  }

  function fail(message: string) {
    end()
    playSound('alert')
    error.textContent = message
    error.hidden = false
    if (!panel.hidden && !receipt.hidden) void challenge.start()
  }

  function reject(status: number, body: ApiEnvelope | null) {
    const issue = body?.success === false ? body.error : null
    if (issue?.code === 'VALIDATION_ERROR' && Array.isArray(issue.details) && issue.details.length) {
      end()
      playSound('alert')
      change.click()
      validate(issue.details)
      return
    }
    fail(failureMessage(status, issue?.code))
  }

  function complete(heading: string, text: string, when?: string) {
    end()
    form.reset()
    data = {}
    summary.replaceChildren()
    title.textContent = heading
    copy.textContent = text
    stamp.textContent = 'Received'
    if (schedule) schedule.textContent = when ?? ''
    stamp.hidden = reset.hidden = false
    actions.hidden = summary.hidden = true
    receipt.focus()
  }

  function activate(active: boolean) {
    if (!active) challenge.clear()
    else if (!receipt.hidden && !actions.hidden && !change.disabled) void challenge.start()
  }

  return { show, hide, begin, end, fail, reject, complete, activate, validate, confirm, change, reset }
}
