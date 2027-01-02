import { acknowledge, failureMessage } from '@/lib/forms'
import { getBrowserTimezone } from '@/lib/submission-context'
import { verification } from '@/lib/turnstile'

export function mountGuestbookInteractions() {
  const compose = document.querySelector<HTMLElement>('#compose')
  const signedOut = compose?.querySelector<HTMLElement>('[data-signed-out]')
  const noteForm = compose?.querySelector<HTMLFormElement>('#note')
  const noteBody = noteForm?.querySelector<HTMLTextAreaElement>('#note-body')
  const noteStatus = compose?.querySelector<HTMLElement>('[data-note-status]')
  const visitor = noteForm?.querySelector<HTMLElement>('[data-visitor]')
  const signOut = noteForm?.querySelector<HTMLButtonElement>('[data-exit]')
  const submit = noteForm?.querySelector<HTMLButtonElement>('[type="submit"]')
  if (compose && signedOut && noteForm && noteBody && noteStatus && visitor && submit && !compose.dataset.sessionBound) {
    compose.dataset.sessionBound = 'true'
    const controller = new AbortController()
    const challenge = verification(compose, submit, controller.signal)
    let signedIn = false

    const showSignedOut = (message = '') => {
      signedIn = false
      signedOut.hidden = false
      noteForm.hidden = true
      challenge.clear()
      noteStatus.textContent = message
      submit.disabled = true
    }
    const showSignedIn = (name: string) => {
      signedIn = true
      signedOut.hidden = true
      noteForm.hidden = false
      visitor.textContent = `Signed in as ${name || 'your Google account'}.`
      noteStatus.textContent = ''
      void challenge.start()
    }
    const loadSession = async () => {
      try {
        const response = await fetch('/api/auth/guestbook-session', {
          credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
        })
        const result = await response.json().catch(() => null)
        if (controller.signal.aborted) return
        if (response.ok && result?.success === true && result.data) showSignedIn(typeof result.data.name === 'string' ? result.data.name : '')
        else showSignedOut()
      } catch {
        if (!controller.signal.aborted) showSignedOut('Sign in to leave a note.')
      }
    }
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
      submit.disabled = true
      noteBody.readOnly = true
      noteStatus.textContent = 'Posting your note…'
      try {
        const response = await fetch('/api/guestbook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ message: noteBody.value.trim(), turnstileToken, timezone: getBrowserTimezone() }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]),
        })
        const result = await response.json().catch(() => null)
        if (!response.ok || result?.success !== true) {
          if (response.status === 401) showSignedOut('Your sign-in expired. Sign in again to leave a note.')
          else {
            noteStatus.textContent = failureMessage(response.status, result?.error?.code)
            void challenge.start()
          }
          return
        }
        noteForm.reset()
        noteStatus.textContent = 'Your note was sent for moderation.'
        acknowledge('guestbook')
        void challenge.start()
      } catch {
        noteStatus.textContent = 'The note could not be confirmed. Check the guestbook before trying again.'
        void challenge.start()
      } finally {
        noteBody.readOnly = false
        if (signedIn) submit.disabled = true
      }
    }, { signal: controller.signal })
    signOut?.addEventListener('click', async () => {
      try {
        await fetch('/api/auth/guestbook-logout', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin', signal: controller.signal,
        })
      } finally {
        noteForm.reset()
        showSignedOut('Signed out.')
      }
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
    const update = () => {
      if (!range) return
      const first = Math.round(track.scrollLeft / Math.max(1, track.children[0].getBoundingClientRect().width + 14)) + 1
      range.textContent = `${first} of ${track.children.length}`
    }
    const move = (delta: number) => {
      const cards = [...track.children] as HTMLElement[]
      const current = Math.round(track.scrollLeft / Math.max(1, cards[0].offsetWidth + 14))
      const target = cards[(current + delta + cards.length) % cards.length]
      track.scrollTo({ left: target.offsetLeft, behavior: 'smooth' })
    }
    controls.hidden = false
    previous?.addEventListener('click', () => move(-1))
    next?.addEventListener('click', () => move(1))
    track.addEventListener('scroll', update, { passive: true })
    update()
  })
}
