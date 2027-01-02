import { required } from '@/lib/dom'
import { acknowledge, draft, keepDraft, send } from '@/lib/forms'
import { reviewPanel } from './review'

export function mountMessage(panel: HTMLElement, signal: AbortSignal, indicate: (text: string) => void) {
  const form = required<HTMLFormElement>(panel, '#contact-form')
  const body = required<HTMLTextAreaElement>(form, '[name=message]')
  const meter = required(form, '#length span')
  const review = reviewPanel(panel, form, signal)
  keepDraft(form, 'nau:draft:message', signal)

  function update() {
    meter.textContent = body.value.length + ' / 5000'
    indicate(Object.keys(draft(form)).length ? 'Editing draft' : 'Ready to write')
  }
  function edit() {
    review.hide()
    form.hidden = false
    update()
    required(form, '[name=name]').focus()
  }
  form.addEventListener('input', update, { signal })
  update()
  form.addEventListener('submit', event => {
    event.preventDefault()
    if (form.hidden || !review.validate()) return
    review.show()
    indicate('In review')
  }, { signal })
  required<HTMLButtonElement>(form, '[type=submit]').disabled = false
  review.change.addEventListener('click', edit, { signal })
  review.reset.addEventListener('click', edit, { signal })
  review.confirm.addEventListener('click', async () => {
    const request = review.begin()
    if (!request) return
    indicate('Sending')
    const { status, body } = await send<{ id: string }>('contact', request.data, request.turnstileToken, signal)
    if (signal.aborted) return
    if (status !== 200 || !body?.success || !body.data?.id) {
      indicate('Check message')
      review.reject(status, body)
      return
    }
    review.complete('Message received', 'Thank you. I’ll review your message and reply by email.')
    indicate('Message received')
    acknowledge('contact')
  }, { signal })
  return review.activate
}
