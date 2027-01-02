import { acknowledge, failureMessage, isUnconfirmed, keepDraft, recall, send } from '@/lib/forms'
import { reducedMotion } from '@/lib/motion'
import { verification } from '@/lib/turnstile'

const draftKey = 'nau:draft:note'

export function mountGuestbookInteractions() {
  const compose = document.querySelector<HTMLElement>('#compose')
  const signedOut = compose?.querySelector<HTMLElement>('[data-signed-out]')
  const noteForm = compose?.querySelector<HTMLFormElement>('#note')
  const noteBody = noteForm?.querySelector<HTMLTextAreaElement>('#note-body')
  const noteStatus = compose?.querySelector<HTMLElement>('[data-note-status]')
  const visitor = noteForm?.querySelector<HTMLElement>('[data-visitor]')
  const signOut = noteForm?.querySelector<HTMLButtonElement>('[data-exit]')
  const submit = noteForm?.querySelector<HTMLButtonElement>('[type="submit"]')
  const sessionRetry = compose?.querySelector<HTMLButtonElement>('[data-session-retry]')
  if (compose && signedOut && noteForm && noteBody && noteStatus && visitor && signOut && submit && sessionRetry && !compose.dataset.sessionBound) {
    compose.dataset.sessionBound = 'true'
    const controller = new AbortController()
    keepDraft(noteForm, draftKey, controller.signal)
    const challenge = verification(compose, submit, controller.signal)
    let signedIn = false

    const show = (state: 'out' | 'in' | 'unknown', message = '') => {
      signedIn = state === 'in'
      signedOut.hidden = state !== 'out'
      noteForm.hidden = !signedIn
      sessionRetry.hidden = state !== 'unknown'
      noteStatus.textContent = message
      if (signedIn) void challenge.start()
      else challenge.clear()
    }
    const loadSession = async () => {
      let status = 0
      let result
      try {
        const response = await fetch('/api/auth/guestbook-session', {
          credentials: 'same-origin', cache: 'no-store',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
        })
        status = response.status
        result = await response.json()
      } catch {
        // No usable answer. That says nothing about whether the visitor is signed in.
      }
      if (controller.signal.aborted) return
      if (status === 200 && result?.success === true) {
        const user = result.data
        if (user) visitor.textContent = `Signed in as ${(typeof user.name === 'string' && user.name) || 'your Google account'}.`
        show(user ? 'in' : 'out')
      } else show('unknown', status === 429
        ? 'Too many sign-in checks. Wait a few minutes, then try again.'
        : 'I couldn’t check whether you’re signed in. Please try again.')
    }
    sessionRetry.addEventListener('click', async () => {
      sessionRetry.disabled = true
      noteStatus.textContent = 'Checking your sign-in…'
      await loadSession()
      sessionRetry.disabled = false
      if (signedIn) noteBody.focus()
      else if (sessionRetry.hidden) noteStatus.focus()
      else sessionRetry.focus()
    }, { signal: controller.signal })
    noteForm.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (!signedIn || !noteBody.value.trim()) {
        noteBody.focus()
        return
      }
      const turnstileToken = challenge.take()
      if (!turnstileToken) {
        noteStatus.textContent = 'Complete the browser verification first.'
        void challenge.start()
        return
      }
      submit.disabled = signOut.disabled = true
      noteBody.readOnly = true
      noteStatus.textContent = 'Posting your note…'
      const { status, body } = await send('guestbook', { message: noteBody.value.trim() }, turnstileToken, controller.signal)
      if (controller.signal.aborted) return
      noteBody.readOnly = signOut.disabled = false
      if (status === 200 && body?.success) {
        noteForm.reset()
        noteStatus.textContent = 'Your note is posted. Refresh the page to see it.'
        acknowledge('guestbook')
      } else if (status === 401) {
        show('out', recall(draftKey)
          ? 'Your sign-in expired. Your note is saved in this tab, so sign in again to post it.'
          : 'Your sign-in expired. Copy your note before you sign in again.')
        return
      } else {
        const code = body?.success === false ? body.error.code : undefined
        noteStatus.textContent = isUnconfirmed(status, code)
          ? 'I couldn’t confirm that your note was posted. Check the guestbook before trying again.'
          : failureMessage(status, code)
      }
      void challenge.start()
    }, { signal: controller.signal })
    signOut.addEventListener('click', async () => {
      signOut.disabled = true
      let done = false
      try {
        const response = await fetch('/api/auth/guestbook-logout', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
        })
        done = response.ok && (await response.json())?.success === true
      } catch {
        // The cookie may still be there, so the visitor is told to try again.
      }
      if (controller.signal.aborted) return
      signOut.disabled = false
      if (!done) {
        noteStatus.textContent = 'Sign-out failed. You may still be signed in on this device, so please try again.'
        return
      }
      noteForm.reset()
      show('out', 'Signed out.')
      noteStatus.focus()
    }, { signal: controller.signal })
    document.addEventListener('astro:before-swap', () => controller.abort(), { once: true })
    void loadSession()
  }

  const readers = [...document.querySelectorAll<HTMLDialogElement>('.note-reader')]
  readers.forEach((reader) => {
    if (reader.dataset.interactionBound) return
    reader.dataset.interactionBound = 'true'
    const host = reader.closest<HTMLElement>('.visitor-carousel, .visitor-log') || document
    const copy = reader.querySelector<HTMLElement>('.note-copy')
    const close = () => { if (reader.open) reader.close() }
    host.querySelectorAll<HTMLButtonElement>('[data-read-note]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const note = trigger.closest<HTMLElement>('.post')
        const header = note?.querySelector(':scope > div')
        const body = note?.querySelector(':scope > p')
        if (!copy || !header || !body) return
        copy.replaceChildren(header.cloneNode(true), body.cloneNode(true))
        reader.showModal()
        reader.scrollTop = 0
      })
    })
    reader.querySelector('header button')?.addEventListener('click', close)
    reader.addEventListener('click', (event) => { if (event.target === reader) close() })
    reader.addEventListener('cancel', close)
    reader.addEventListener('close', () => copy?.replaceChildren())
  })

  const wall = document.querySelector<HTMLElement>('.visitor-log')
  const search = wall?.querySelector<HTMLInputElement>('.find-note input')
  const tools = wall?.querySelector<HTMLElement>('.note-tools')
  const count = wall?.querySelector<HTMLElement>('.note-count')
  const posts = wall?.querySelector<HTMLElement>('#posts')
  if (wall && search && tools && count && posts && !search.dataset.interactionBound) {
    search.dataset.interactionBound = 'true'
    const filter = () => {
      const term = search.value.trim().toLowerCase()
      const notes = [...posts.querySelectorAll<HTMLElement>('.post')]
      let matches = 0
      notes.forEach((note) => {
        const haystack = `${note.querySelector('b')?.textContent || ''} ${note.querySelector('p')?.textContent || ''}`.toLowerCase()
        note.hidden = Boolean(term && !haystack.includes(term))
        if (!note.hidden) matches += 1
      })
      tools.hidden = notes.length === 0
      wall.querySelector<HTMLElement>('.no-notes')?.toggleAttribute('hidden', notes.length === 0 || matches > 0)
      count.textContent = term ? `${matches} of ${notes.length}` : `${matches} ${matches === 1 ? 'note' : 'notes'}`
    }
    search.addEventListener('input', filter)
    filter()
  }

  document.querySelectorAll<HTMLElement>('.visitor-carousel').forEach((panel) => {
    const track = panel.querySelector<HTMLElement>('.ledger-track')
    const controls = panel.querySelector<HTMLElement>('.ledger-controls')
    if (!track || !controls || track.dataset.interactionBound || track.children.length < 2) return
    track.dataset.interactionBound = 'true'
    const previous = controls.querySelector<HTMLButtonElement>('[data-visitor-prev]')
    const next = controls.querySelector<HTMLButtonElement>('[data-visitor-next]')
    const range = controls.querySelector<HTMLElement>('[data-visitor-range]')
    const cards = [...track.children] as HTMLElement[]
    // Cards per view differs by width, so positions come from the layout itself.
    const layout = () => {
      const step = Math.max(1, cards[1].offsetLeft - cards[0].offsetLeft)
      const end = track.scrollWidth - track.clientWidth
      const visible = Math.min(cards.length, Math.max(1, Math.round(track.clientWidth / step)))
      const first = Math.min(cards.length - visible, Math.round(track.scrollLeft / step))
      return { end, visible, first }
    }
    const update = () => {
      const { end, visible, first } = layout()
      if (range) range.textContent = `${visible > 1 ? `${first + 1}–${first + visible}` : first + 1} of ${cards.length}`
      previous?.toggleAttribute('hidden', end <= 2)
      next?.toggleAttribute('hidden', end <= 2)
    }
    const move = (delta: number) => {
      const { end, first } = layout()
      const wrap = delta > 0 ? track.scrollLeft >= end - 2 : track.scrollLeft <= 2
      const left = wrap ? (delta > 0 ? 0 : end) : cards[Math.max(0, Math.min(cards.length - 1, first + delta))].offsetLeft
      track.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' })
    }
    controls.hidden = false
    previous?.addEventListener('click', () => move(-1))
    next?.addEventListener('click', () => move(1))
    track.addEventListener('scroll', update, { passive: true })
    new ResizeObserver(update).observe(track)
    update()
  })
}
