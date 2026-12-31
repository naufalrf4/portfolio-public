import { required } from '@/lib/dom'
import { mountMessage } from './message'
import { mountBooking } from './booking'

const channels = ['message', 'booking'] as const
type Channel = typeof channels[number]

export function mountContact(root: ParentNode, signal: AbortSignal) {
  const station = required(root, '.station')
  const lamp = required(station, '#signal')
  const states = { message: 'Ready to write', booking: 'Checking times' }
  const indicate = (key: Channel) => (text: string) => {
    states[key] = text
    if (station.dataset.channel === key && lamp.textContent !== text) lamp.textContent = text
  }
  const tabs = channels.map(id => required<HTMLButtonElement>(station, '#' + id + '-tab'))
  const panels = channels.map(id => required(station, '#' + id + '-panel'))
  const activate = [
    mountMessage(panels[0], signal, indicate('message')),
    mountBooking(panels[1], signal, indicate('booking')),
  ]

  function select(id: Channel, focus: boolean) {
    station.dataset.channel = id
    lamp.textContent = states[id]
    channels.forEach((channel, i) => {
      const selected = channel === id
      tabs[i].setAttribute('aria-selected', String(selected))
      tabs[i].tabIndex = selected ? 0 : -1
      panels[i].hidden = !selected
      activate[i](selected)
      if (focus && selected) tabs[i].focus({ preventScroll: true })
    })
  }

  function switchTo(id: Channel) {
    if (station.dataset.channel === id) return
    const url = id === 'booking' ? '/contact?tab=booking' : '/contact'
    history.pushState(history.state, '', url)
    select(id, true)
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => switchTo(channels[index]), { signal })
    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const key = event.key
      if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return
      event.preventDefault()
      switchTo(key === 'Home' ? 'message' : key === 'End' ? 'booking' : channels[1 - index])
    }, { signal })
  })
  required(station, '[data-write]').addEventListener('click', () => switchTo('message'), { signal })

  // Keep Contact's two mounted forms during same-document history traversal.
  window.addEventListener('popstate', event => {
    if (location.pathname !== '/contact') return
    event.stopImmediatePropagation()
    select(location.search === '?tab=booking' ? 'booking' : 'message', true)
  }, { capture: true, signal })
  select(station.dataset.channel === 'booking' ? 'booking' : 'message', false)
}
