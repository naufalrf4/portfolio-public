import { acknowledge, failureMessage } from '@/lib/forms'
import { getBrowserTimezone } from '@/lib/submission-context'
import { verification } from '@/lib/turnstile'

function mountAssistant() {
  const launcher = document.querySelector<HTMLButtonElement>('#ask')
  const dialog = document.querySelector<HTMLDialogElement>('#assistant')
  if (!launcher || !dialog || launcher.dataset.interactionBound) return
  launcher.dataset.interactionBound = 'true'
  const close = () => { if (dialog.open) dialog.close(); launcher.setAttribute('aria-expanded', 'false'); launcher.focus({ preventScroll: true }) }
  launcher.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); launcher.setAttribute('aria-expanded', 'true'); dialog.querySelector<HTMLInputElement>('#question')?.focus() })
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

function bindPanelTabs(buttons: HTMLButtonElement[], panels: HTMLElement[], group: string) {
  if (buttons.length === 0 || panels.length === 0 || buttons[0].dataset.interactionBound) return
  const owner = buttons[0].closest<HTMLElement>('[role="tablist"]')?.parentElement
  let activeIndex = buttons.findIndex((button) => button.getAttribute('aria-selected') === 'true')
  if (activeIndex < 0) activeIndex = 0
  const setActive = (index: number) => {
    const nextIndex = Math.max(0, Math.min(index, Math.min(buttons.length, panels.length) - 1))
    const direction = nextIndex >= activeIndex ? 'next' : 'previous'
    panels.forEach((panel) => delete panel.dataset.panelState)
    if (owner) void owner.offsetWidth
    owner?.setAttribute('data-panel-direction', direction)
    buttons.forEach((button, buttonIndex) => {
      const active = buttonIndex === nextIndex
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-selected', String(active))
      button.setAttribute('aria-pressed', String(active))
      button.tabIndex = active ? 0 : -1
      const panel = panels[buttonIndex]
      if (!panel) return
      if (!button.id) button.id = `${group}-tab-${buttonIndex}`
      if (!panel.id) panel.id = `${group}-panel-${buttonIndex}`
      button.setAttribute('aria-controls', panel.id)
      panel.setAttribute('role', 'tabpanel')
      panel.setAttribute('aria-labelledby', button.id)
      panel.hidden = !active
      if (active) panel.dataset.panelState = 'enter'
      else delete panel.dataset.panelState
    })
    activeIndex = nextIndex
    window.setTimeout(() => owner?.removeAttribute('data-panel-direction'), 520)
  }
  buttons.forEach((button, index) => {
    button.dataset.interactionBound = 'true'
    button.addEventListener('click', () => setActive(index))
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const delta = event.key === 'ArrowRight' ? 1 : -1
      const nextIndex = (activeIndex + delta + buttons.length) % buttons.length
      setActive(nextIndex)
      buttons[nextIndex].focus()
    })
  })
  setActive(activeIndex)
}

function mountHomeInteractions() {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-tool]')]
  const panels = [...document.querySelectorAll<HTMLElement>('[data-tool-panel]')]
  bindPanelTabs(tabs, panels, 'tool')

  const roleNode = document.querySelector<HTMLElement>('[data-role-rotation]')
  const roleText = roleNode?.querySelector<HTMLElement>('.role-text')
  const roleEcho = roleNode?.querySelector<HTMLElement>('.role-echo')
  const roleNext = roleNode?.querySelector<HTMLButtonElement>('[data-advance]')
  const roleStatus = roleNode?.querySelector<HTMLElement>('[role="status"]')
  const roleValues = roleNode ? JSON.parse(roleNode.dataset.roles || '[]') as string[] : []
  if (roleNode && roleText && roleNext && roleValues.length > 1 && !roleNode.dataset.interactionBound) {
    roleNode.dataset.interactionBound = 'true'
    let roleIndex = Math.max(0, roleValues.indexOf(roleText.textContent || ''))
    let timer = 0
    let visible = true
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const settle = () => {
      roleNode.classList.remove('scanning')
      if (roleEcho) roleEcho.textContent = ''
    }
    const schedule = () => {
      window.clearTimeout(timer)
      if (visible && !roleNext.matches(':focus-visible') && !reduced.matches && !document.hidden) {
        timer = window.setTimeout(() => stepRole(), 3650)
        roleNode.dataset.rotating = 'true'
      } else roleNode.dataset.rotating = 'false'
    }
    const stepRole = (manual = false) => {
      settle()
      const previous = roleText.textContent || ''
      roleIndex = (roleIndex + 1) % roleValues.length
      if (!reduced.matches && !document.hidden) {
        if (roleEcho) roleEcho.textContent = previous
        void roleNode.offsetWidth
        roleNode.classList.add('scanning')
      }
      roleText.textContent = roleValues[roleIndex]
      if (manual && roleStatus) roleStatus.textContent = roleValues[roleIndex]
      schedule()
    }
    roleNext.addEventListener('click', () => stepRole(true))
    roleNode.addEventListener('animationend', (event) => { if ((event as AnimationEvent).animationName === 'role-scan') settle() })
    roleNode.addEventListener('focusin', schedule)
    roleNode.addEventListener('focusout', () => queueMicrotask(schedule))
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule() }) : null
    observer?.observe(roleNode)
    document.addEventListener('astro:before-swap', () => { observer?.disconnect(); window.clearTimeout(timer); settle() }, { once: true })
    schedule()
  }
}

function mountPortraitInteractions() {
  const optics = document.querySelector<HTMLElement>('.optics')
  const aperture = optics?.querySelector<HTMLButtonElement>('.aperture')
  if (!optics || !aperture || aperture.dataset.interactionBound) return
  aperture.dataset.interactionBound = 'true'
  const show = (natural: boolean) => {
    aperture.setAttribute('aria-pressed', String(natural))
    aperture.setAttribute('aria-label', natural ? 'Show amber portrait' : 'Show original portrait')
  }
  aperture.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') show(true) })
  aperture.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') show(false) })
  aperture.addEventListener('click', (event) => { if (event.pointerType !== 'mouse') show(aperture.getAttribute('aria-pressed') !== 'true') })
}

function mountGuestbookInteractions() {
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

function mountWorkInteractions() {
  const rows = [...document.querySelectorAll<HTMLElement>('.project-row')]
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')]
  const query = document.querySelector<HTMLInputElement>('#project-query')
  const count = document.querySelector<HTMLElement>('[data-match-count]')
  const empty = document.querySelector<HTMLElement>('[data-no-results]')
  if (!rows.length || !buttons.length || !query || query.dataset.interactionBound) return

  query.dataset.interactionBound = 'true'
  let filter = 'all'
  const render = () => {
    const text = query.value.trim().toLowerCase()
    let visible = 0
    rows.forEach((row) => {
      const match = (filter === 'all' || row.dataset.category === filter) && (text === '' || row.dataset.search?.toLowerCase().includes(text))
      row.hidden = !match
      if (match) visible += 1
    })
    if (count) count.textContent = `${visible} ${visible === 1 ? 'match' : 'matches'}`
    if (empty) empty.hidden = visible > 0
  }
  buttons.forEach((button) => button.addEventListener('click', () => {
    filter = button.dataset.filter || 'all'
    buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
    render()
  }))
  query.addEventListener('input', render)
  render()
}

function mountCollaborationInteractions() {
  const topicButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-topic-index]')]
  const topicPanels = [...document.querySelectorAll<HTMLElement>('[data-topic-panel]')]
  bindPanelTabs(topicButtons, topicPanels, 'collaboration')
  const phaseButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-phase-index]')]
  const phasePanels = [...document.querySelectorAll<HTMLElement>('[data-phase-panel]')]
  bindPanelTabs(phaseButtons, phasePanels, 'process')
}

function mountQuickProfile() {
  const trigger = document.querySelector<HTMLButtonElement>('.quick-trigger')
  const dialog = document.querySelector<HTMLDialogElement>('#quick-file')
  if (!trigger || !dialog || trigger.dataset.interactionBound) return
  trigger.dataset.interactionBound = 'true'
  const close = () => dialog.close()
  trigger.addEventListener('click', () => { dialog.showModal(); dialog.querySelector<HTMLElement>('.handset-display')?.focus({ preventScroll: true }) })
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || (event.target instanceof Element && (event.target.closest('[data-close-brief]') || event.target.closest('a')))) close()
  })
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close() })
}

function mountAboutInteractions() {
  const pass = document.querySelector<HTMLButtonElement>('.pass-switch')
  if (pass && !pass.dataset.interactionBound) {
    pass.dataset.interactionBound = 'true'
    pass.addEventListener('click', () => pass.setAttribute('aria-pressed', String(pass.getAttribute('aria-pressed') !== 'true')))
  }

  const toolInspection = document.querySelector<HTMLElement>('#tool-inspection')
  const toolDetails = [...document.querySelectorAll<HTMLDetailsElement>('.expertise details[data-tool-name]')]
  if (toolInspection && toolDetails.length && !toolInspection.dataset.interactionBound) {
    toolInspection.dataset.interactionBound = 'true'
    const plate = toolInspection.querySelector<HTMLElement>('.study-plate')
    const name = toolInspection.querySelector<HTMLElement>('figcaption span:first-child')
    const count = toolInspection.querySelector<HTMLElement>('figcaption span:last-child')
    const selectTool = (detail: HTMLElement) => {
      const image = detail.querySelector<HTMLImageElement>('summary img')
      if (!image || !plate || !name || !count) return
      const next = image.cloneNode(true) as HTMLImageElement
      next.loading = 'eager'
      plate.replaceChildren(next)
      name.textContent = detail.dataset.toolName || 'Toolkit'
      count.textContent = `${detail.dataset.toolCount || '0'} skills`
    }
    toolDetails.forEach((detail) => {
      detail.addEventListener('toggle', () => { if (detail.open) selectTool(detail) })
      detail.querySelector('summary')?.addEventListener('click', () => selectTool(detail))
    })
  }

  const filterButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-record-filter]')]
  const recordItems = [...document.querySelectorAll<HTMLElement>('[data-records] > li')]
  const recordPoints = [...document.querySelectorAll<HTMLButtonElement>('.chrono-point[data-index]')]
  const recordPreviews = [...document.querySelectorAll<HTMLElement>('[data-record-preview]')]
  const recordDialog = document.querySelector<HTMLDialogElement>('#chrono-record')
  const recordTrack = document.querySelector<HTMLElement>('[data-records]')
  const career = document.querySelector<HTMLElement>('#career')
  if (filterButtons.length && recordItems.length && !filterButtons[0].dataset.interactionBound) {
    filterButtons[0].dataset.interactionBound = 'true'
    let activeRecord = Number(document.querySelector<HTMLElement>('.chrono-point[data-current]')?.dataset.index || 0)
    let activeFilter = filterButtons.find((button) => button.getAttribute('aria-pressed') === 'true')?.dataset.recordFilter || 'work'
    let tuneTimer = 0
    const selectRecord = (index: number, open = false) => {
      activeRecord = index
      recordPoints.forEach((point) => point.toggleAttribute('data-current', Number(point.dataset.index) === index))
      recordPreviews.forEach((preview) => preview.setAttribute('aria-hidden', String(Number(preview.dataset.recordPreview) !== index)))
      if (open && recordDialog) {
        recordDialog.querySelectorAll<HTMLElement>('[data-record-dialog]').forEach((panel) => { panel.hidden = panel.dataset.recordDialog !== String(index) })
        if (!recordDialog.open) recordDialog.showModal()
      }
    }
    const applyFilter = (button: HTMLButtonElement) => {
      const filter = button.dataset.recordFilter || 'work'
      const previousIndex = filterButtons.findIndex((item) => item.dataset.recordFilter === activeFilter)
      const nextIndex = filterButtons.findIndex((item) => item === button)
      const changed = filter !== activeFilter
      filterButtons.forEach((item) => {
        const active = item === button
        item.setAttribute('aria-pressed', String(active))
        item.setAttribute('aria-selected', String(active))
        item.tabIndex = active ? 0 : -1
      })
      recordItems.forEach((item) => { item.hidden = item.dataset.recordType !== filter })
      const firstVisible = recordItems.find((item) => !item.hidden)
      recordTrack?.toggleAttribute('data-dense', recordItems.filter((item) => !item.hidden).length > 6)
      if (firstVisible) selectRecord(Number(firstVisible.querySelector<HTMLElement>('.chrono-point')?.dataset.index || 0))
      if (changed && career) {
        career.removeAttribute('data-tune')
        void career.offsetWidth
        career.dataset.tune = nextIndex >= previousIndex ? 'next' : 'previous'
        window.clearTimeout(tuneTimer)
        tuneTimer = window.setTimeout(() => career.removeAttribute('data-tune'), 520)
      }
      activeFilter = filter
    }
    filterButtons.forEach((button) => button.addEventListener('click', () => applyFilter(button)))
    recordPoints.forEach((point) => {
      point.addEventListener('pointerover', (event) => { if (event.pointerType === 'mouse') selectRecord(Number(point.dataset.index)) })
      point.addEventListener('focusin', () => selectRecord(Number(point.dataset.index)))
      point.addEventListener('click', () => selectRecord(Number(point.dataset.index), true))
    })
    document.querySelector<HTMLButtonElement>('[data-open-chrono]')?.addEventListener('click', () => selectRecord(activeRecord, true))
    recordDialog?.addEventListener('click', (event) => { if (event.target === recordDialog || (event.target instanceof Element && event.target.closest('[data-close-chrono]'))) recordDialog.close() })
    applyFilter(filterButtons.find((button) => button.dataset.recordFilter === 'work') || filterButtons[0])
  }

  const awardButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-award-index]')]
  const awardFeature = document.querySelector<HTMLButtonElement>('[data-award-open]')
  const awardFeatureImage = awardFeature?.querySelector<HTMLImageElement>('[data-award-feature-image]')
  const awardGallery = document.querySelector<HTMLElement>('[data-award-gallery]')
  const awardPhotoStrip = document.querySelector<HTMLElement>('[data-award-photo-strip]')
  const awardCopy = document.querySelector<HTMLElement>('[data-award-copy]')
  const achievementDialog = document.querySelector<HTMLDialogElement>('#achievement-record')
  if (awardButtons.length && awardFeature && achievementDialog && !awardButtons[0].dataset.interactionBound) {
    awardButtons[0].dataset.interactionBound = 'true'
    let activeAward = 0
    const setPhotoMode = (panel: HTMLElement, open: boolean, image?: HTMLImageElement) => {
      const details = panel.querySelector<HTMLElement>('.achievement-file')
      const viewer = panel.querySelector<HTMLElement>('[data-achievement-photo-view]')
      const viewerImage = panel.querySelector<HTMLImageElement>('[data-achievement-photo-view-image]')
      const caption = panel.querySelector<HTMLElement>('[data-achievement-photo-view-caption]')
      if (!details || !viewer || !viewerImage) return
      if (open && image) {
        viewerImage.src = image.currentSrc || image.src
        viewerImage.alt = image.alt || 'Achievement photo'
        if (caption) caption.textContent = image.alt || 'Achievement photo'
        panel.dataset.photoMode = 'true'
        details.hidden = true
        viewer.hidden = false
      } else {
        delete panel.dataset.photoMode
        details.hidden = false
        viewer.hidden = true
      }
    }
    const selectPhoto = (index: number) => {
      const photos = [...(awardPhotoStrip?.querySelectorAll<HTMLButtonElement>('[data-award-photo-index]') || [])]
      const selected = photos[index]
      const image = selected?.querySelector<HTMLImageElement>('img')
      if (!image || !awardFeatureImage) return
      photos.forEach((button, photoIndex) => button.setAttribute('aria-pressed', String(photoIndex === index)))
      awardFeatureImage.src = image.currentSrc || image.src
      awardFeatureImage.alt = image.alt || awardFeatureImage.alt
      const caption = document.querySelector<HTMLElement>('[data-award-caption]')
      if (caption) caption.textContent = selected.querySelector('.sr')?.textContent || ''
    }
    const selectAward = (index: number, open = false) => {
      const panel = achievementDialog.querySelector<HTMLElement>(`[data-achievement-dialog="${index}"]`)
      if (!panel) return
      activeAward = index
      setPhotoMode(panel, false)
      awardButtons.forEach((button) => button.setAttribute('aria-selected', String(Number(button.dataset.awardIndex) === index)))
      awardFeature.dataset.awardOpen = String(index)
      const panelImage = panel.querySelector<HTMLImageElement>('[data-dialog-feature] img')
      if (awardFeatureImage && panelImage) { awardFeatureImage.src = panelImage.currentSrc || panelImage.src; awardFeatureImage.alt = panelImage.alt }
      const heading = panel.querySelector('h3')?.textContent || 'Open achievement'
      awardFeature.setAttribute('aria-label', heading)
      if (awardCopy) {
        const panelCopy = panel.querySelector<HTMLElement>('.achievement-file > div')
        if (panelCopy) awardCopy.replaceChildren(...[...panelCopy.childNodes].map((node) => node.cloneNode(true)))
      }
      if (awardPhotoStrip) {
        const panelPhotos = [...panel.querySelectorAll<HTMLButtonElement>('.film [data-dialog-photo-index]')]
        awardPhotoStrip.replaceChildren(...panelPhotos.map((button, photoIndex) => {
          const clone = button.cloneNode(true) as HTMLButtonElement
          clone.removeAttribute('data-dialog-photo-index')
          clone.dataset.awardPhotoIndex = String(photoIndex)
          return clone
        }))
        selectPhoto(0)
      }
      if (open) {
        achievementDialog.querySelectorAll<HTMLElement>('[data-achievement-dialog]').forEach((item) => { item.hidden = item.dataset.achievementDialog !== String(index) })
        if (!achievementDialog.open) achievementDialog.showModal()
      }
    }
    awardButtons.forEach((button) => button.addEventListener('click', () => selectAward(Number(button.dataset.awardIndex), false)))
    awardGallery?.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null
      const photo = target?.closest<HTMLButtonElement>('[data-award-photo-index]')
      if (photo) { event.preventDefault(); const index = Number(photo.dataset.awardPhotoIndex || 0); selectAward(activeAward, true); selectPhoto(index); return }
      if (target?.closest('[data-award-open]')) selectAward(activeAward, true)
    })
    achievementDialog.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null
      const back = target?.closest<HTMLButtonElement>('[data-back-achievement]')
      if (back) {
        const panel = back.closest<HTMLElement>('[data-achievement-dialog]')
        if (panel) setPhotoMode(panel, false)
        return
      }
      const feature = target?.closest<HTMLButtonElement>('[data-dialog-feature]')
      if (feature) {
        const panel = feature.closest<HTMLElement>('[data-achievement-dialog]')
        const image = feature.querySelector<HTMLImageElement>('img')
        if (panel && image) setPhotoMode(panel, true, image)
        return
      }
      const photo = target?.closest<HTMLButtonElement>('[data-dialog-photo-index]')
      if (photo) {
        const panel = photo.closest<HTMLElement>('[data-achievement-dialog]')
        const image = photo.querySelector<HTMLImageElement>('img')
        const feature = panel?.querySelector<HTMLImageElement>('[data-dialog-feature] img')
        panel?.querySelectorAll<HTMLButtonElement>('[data-dialog-photo-index]').forEach((button) => button.setAttribute('aria-pressed', String(button === photo)))
        if (image && feature) { feature.src = image.currentSrc || image.src; feature.alt = image.alt }
        return
      }
      if (target === achievementDialog || target?.closest('[data-close-achievement]')) achievementDialog.close()
    })
    selectAward(0)
  }
}

function mountProjectGallery() {
  const gallery = document.querySelector<HTMLElement>('[data-project-gallery]')
  const feature = gallery?.querySelector<HTMLImageElement>('[data-project-feature] img')
  const film = gallery?.querySelector<HTMLElement>('[data-project-film]')
  if (!gallery || !feature || !film || gallery.dataset.interactionBound) return
  gallery.dataset.interactionBound = 'true'
  film.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-project-photo-index]') : null
    if (!target) return
    const image = target.querySelector<HTMLImageElement>('img')
    if (!image) return
    film.querySelectorAll<HTMLButtonElement>('[data-project-photo-index]').forEach((button) => button.setAttribute('aria-pressed', String(button === target)))
    feature.src = image.currentSrc || image.src
    feature.alt = image.alt
  })
}

function mountImageViewers() {
  const root = document.querySelector<HTMLElement>('#main')
  const galleries = root ? [...root.querySelectorAll<HTMLElement>('.gallery:has(.enlarge)')].filter((gallery) => !gallery.matches('[data-award-gallery], [data-dialog-gallery], .achievement-gallery')) : []
  if (!root || !galleries.length || root.querySelector('.gallery-viewer')) return
  const viewer = document.createElement('dialog')
  viewer.className = 'viewer night gallery-viewer'
  viewer.setAttribute('aria-label', 'Image viewer')
  viewer.innerHTML = '<form method="dialog"><button class="icon-btn" aria-label="Close image" type="submit">×</button></form><div class="view-image"></div><div class="view-controls"><button class="icon-btn" aria-label="Previous image" type="button">←</button><span class="mono" aria-live="polite"></span><button class="icon-btn" aria-label="Next image" type="button">→</button></div>'
  root.append(viewer)
  let activeGallery: HTMLElement | null = null
  let activeIndex = 0
  const activeThumbs = () => [...(activeGallery?.querySelectorAll<HTMLButtonElement>('.film button') || [])]
  const render = () => {
    if (!activeGallery) return
    const thumbs = activeThumbs()
    const source = thumbs[activeIndex]?.querySelector<HTMLImageElement>('img') || activeGallery.querySelector<HTMLImageElement>('.enlarge img')
    if (!source) return
    const image = source.cloneNode(true) as HTMLImageElement
    image.loading = 'eager'
    viewer.querySelector('.view-image')?.replaceChildren(image)
    const controls = viewer.querySelector<HTMLElement>('.view-controls')
    if (controls) controls.hidden = thumbs.length < 2
    const counter = viewer.querySelector<HTMLElement>('.view-controls span')
    if (counter) counter.textContent = thumbs.length > 1 ? `${activeIndex + 1} / ${thumbs.length}` : ''
  }
  const move = (delta: number) => {
    const thumbs = activeThumbs()
    if (thumbs.length < 2) return
    activeIndex = (activeIndex + delta + thumbs.length) % thumbs.length
    thumbs[activeIndex].click()
    render()
  }
  viewer.querySelector<HTMLButtonElement>('[aria-label="Previous image"]')?.addEventListener('click', () => move(-1))
  viewer.querySelector<HTMLButtonElement>('[aria-label="Next image"]')?.addEventListener('click', () => move(1))
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') move(-1)
    if (event.key === 'ArrowRight') move(1)
  })
  viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close() })
  galleries.forEach((gallery) => {
    const feature = gallery.querySelector<HTMLButtonElement>('.enlarge')
    const thumbs = [...gallery.querySelectorAll<HTMLButtonElement>('.film button')]
    feature?.addEventListener('click', () => {
      activeGallery = gallery
      activeIndex = Math.max(0, thumbs.findIndex((button) => button.getAttribute('aria-pressed') === 'true'))
      if (!viewer.open) viewer.showModal()
      render()
    })
  })
}

export function mountPageInteractions() {
  mountAssistant()
  mountHomeInteractions()
  mountPortraitInteractions()
  mountGuestbookInteractions()
  mountWorkInteractions()
  mountCollaborationInteractions()
  mountQuickProfile()
  mountAboutInteractions()
  mountProjectGallery()
  mountImageViewers()
}
