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
    'unsupported-callback': () => void
    'before-interactive-callback': () => void
    'after-interactive-callback': () => void
  }): string
  remove(widget: string): void
}

declare global {
  interface Window { turnstile?: Turnstile }
}

// Covers a check that never answers. Waiting for the visitor's own click does not count.
const checkLimit = 30_000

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
  let timer: number | undefined

  function removeWidget() {
    clearTimeout(timer)
    if (widget) window.turnstile?.remove(widget)
    widget = undefined
  }

  function clear() {
    revision++
    token = ''
    submit.disabled = true
    removeWidget()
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
    let unsupported = false
    function failed(message = 'Verification couldn’t finish.') {
      if (owner !== revision || unsupported) return
      clearTimeout(timer)
      token = ''
      submit.disabled = true
      retry.hidden = false
      status.textContent = message
    }
    function wait() {
      if (owner !== revision || token) return
      clearTimeout(timer)
      status.textContent = 'Checking your browser…'
      timer = window.setTimeout(() => {
        removeWidget()
        failed('Verification is taking too long.')
      }, checkLimit)
    }
    wait()
    try {
      const api = await loadTurnstile()
      if (owner !== revision) return
      widget = api.render(container, {
        sitekey, action, theme: 'light', size: container.clientWidth < 300 ? 'compact' : 'normal',
        retry: 'never', 'refresh-expired': 'manual', 'response-field': false,
        callback(value) {
          if (owner !== revision || !retry.hidden) return
          clearTimeout(timer)
          token = value
          submit.disabled = !token
          status.textContent = ''
        },
        'error-callback': () => failed(),
        'expired-callback': () => failed('Verification expired.'),
        'timeout-callback': () => failed('Verification expired.'),
        'unsupported-callback': () => {
          failed('This browser can’t run the security check. Please try another browser.')
          unsupported = true
          retry.hidden = true
        },
        'before-interactive-callback': () => {
          if (owner !== revision) return
          clearTimeout(timer)
          status.textContent = 'Please complete the check above.'
        },
        'after-interactive-callback': wait,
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
