export function mountAssistant() {
  // The launcher persists across route swaps but each page renders its own
  // dialog, so the launcher is bound once and finds the live dialog on click.
  const launcher = document.querySelector<HTMLButtonElement>('#ask')
  if (launcher && !launcher.dataset.interactionBound) {
    launcher.dataset.interactionBound = 'true'
    launcher.addEventListener('click', () => {
      const current = document.querySelector<HTMLDialogElement>('#assistant')
      if (!current) return
      if (!current.open) current.showModal()
      launcher.setAttribute('aria-expanded', 'true')
      current.querySelector<HTMLInputElement>('#question')?.focus()
    })
  }
  const dialog = document.querySelector<HTMLDialogElement>('#assistant')
  if (!dialog || dialog.dataset.interactionBound) return
  dialog.dataset.interactionBound = 'true'
  launcher?.setAttribute('aria-expanded', 'false')
  const close = () => { if (dialog.open) dialog.close(); launcher?.setAttribute('aria-expanded', 'false'); launcher?.focus({ preventScroll: true }) }
  dialog.querySelector('[data-close-assistant]')?.addEventListener('click', close)
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close() })
  const transcript = dialog.querySelector<HTMLElement>('.transcript')
  const form = dialog.querySelector<HTMLFormElement>('.compose')
  const input = dialog.querySelector<HTMLInputElement>('#question')
  const starters = [...dialog.querySelectorAll<HTMLButtonElement>('.ask-starters button')]
  const add = (text: string, user = false) => {
    const row = document.createElement('div'); row.className = `message ${user ? 'visitor' : 'reply'}`
    const p = document.createElement('p'); p.textContent = text; row.append(p); transcript?.append(row); transcript?.scrollTo({ top: transcript.scrollHeight, behavior: 'smooth' })
  }
  const answer = (question: string) => {
    const q = question.toLowerCase()
    if (/book|call|meeting|schedule/.test(q)) return 'I can open the booking station. Choose a time there and review the request before sending it.'
    if (/contact|hire|email|reach/.test(q)) return 'The Contact page has a message channel and a booking channel. I can take you there.'
    if (/experience|work|company|job|role/.test(q)) return 'Naufal’s complete work history is on About, in the My journey timeline.'
    if (/iot|sensor|mqtt|hardware/.test(q)) return 'Browse Work and filter the archive by the IoT category to see the sensor systems.'
    if (/publication|article|writing/.test(q)) return 'The Publications shelf links to Naufal’s engineering notes and external writing.'
    return 'I only answer from the public portfolio records. Try asking about projects, experience, publications or contact.'
  }
  const send = (value: string) => { const text = value.trim(); if (!text) return; add(text, true); if (input) input.value = ''; window.setTimeout(() => add(answer(text)), 360) }
  form?.addEventListener('submit', (event) => { event.preventDefault(); if (input) send(input.value) })
  starters.forEach((button) => button.addEventListener('click', () => send(button.textContent || '')))
  dialog.addEventListener('cancel', close)
}
