import { required } from './dom'

interface Turnstile {
  render(element: HTMLElement, options: {
    sitekey: string
    action: string
    size: 'compact' | 'normal'
    theme: 'light'
    retry: 'never'
    'refresh-expired': 'manual'
    'response-field': false
    callback: (token: string) => void
    'expired-callback': () => void
    'error-callback': () => void
    'timeout-callback': () => void
  }): string
  remove(widget: string): void
}

declare global {
  interface Window { turnstile?: Turnstile }
}

let loading: Promise<Turnstile> | undefined

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  return loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = window.setTimeout(fail, 12000)
    function fail() {
      clearTimeout(timeout)
      script.remove()
      loading = undefined
      reject(new Error('Verification script unavailable'))
    }
    script.addEventListener('load', () => {
      clearTimeout(timeout)
      if (window.turnstile) resolve(window.turnstile)
      else fail()
    }, { once: true })
    script.addEventListener('error', fail, { once: true })
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    document.head.append(script)
  })
}

export function verification(panel: HTMLElement, submit: HTMLButtonElement, signal: AbortSignal) {
  const host = required(panel, '[data-verification]')
  const container = required(host, '[data-widget]')
  const status = required(host, '[role=status]')
  const retry = required<HTMLButtonElement>(host, '[data-recheck]')
  let widget: string | undefined
  let token = ''
  let revision = 0

  function clear() {
    revision++
    token = ''
    submit.disabled = true
    if (widget) window.turnstile?.remove(widget)
    widget = undefined
    host.hidden = true
    retry.hidden = true
    status.textContent = ''
  }

  async function start() {
    if (!host.hidden || signal.aborted) return
    const owner = ++revision
    const { sitekey, verification: action } = host.dataset
    host.hidden = false
    submit.disabled = true
    if (!sitekey || !action) {
      status.textContent = 'Verification isn’t available right now. Please try again later.'
      return
    }
    status.textContent = 'Checking your browser…'
    function failed(expired = false) {
      if (owner !== revision) return
      token = ''
      submit.disabled = true
      retry.hidden = false
      status.textContent = expired ? 'Verification expired.' : 'Verification couldn’t finish.'
    }
    try {
      const api = await loadTurnstile()
      if (owner !== revision) return
      widget = api.render(container, {
        sitekey, action, theme: 'light', size: container.clientWidth < 300 ? 'compact' : 'normal',
        retry: 'never', 'refresh-expired': 'manual', 'response-field': false,
        callback(value) {
          if (owner !== revision || !retry.hidden) return
          token = value
          submit.disabled = !token
          status.textContent = ''
        },
        'error-callback': () => failed(),
        'expired-callback': () => failed(true),
        'timeout-callback': () => failed(true),
      })
    } catch {
      failed()
    }
  }

  retry.addEventListener('click', () => { clear(); void start() }, { signal })
  signal.addEventListener('abort', clear, { once: true })
  return {
    start,
    clear,
    take() {
      const current = token
      if (current) clear()
      return current
    },
  }
}
