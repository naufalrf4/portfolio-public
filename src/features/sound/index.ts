import { getPref, setPref } from '@/lib/preferences'

const volume = { select: .29, projector: .22, paper: .42, terminal: .24, confirm: .31, alert: .2 }
type Sound = keyof typeof volume
const clips = new Map<Sound, HTMLAudioElement>()
let enabled = getPref('sound') === 'on'
let listening = false
let current: HTMLAudioElement | undefined
let last = -Infinity

function stopSound() {
  current?.pause()
  current = undefined
}

export function playSound(name: Sound) {
  if (!enabled || document.hidden) return
  const now = performance.now()
  if (now - last < 110 && name !== 'alert' && name !== 'confirm') return
  last = now
  stopSound()
  let clip = clips.get(name)
  if (!clip) {
    clip = new Audio('/assets/sound/' + name + '.mp3')
    clip.volume = volume[name]
    clips.set(name, clip)
  }
  current = clip
  clip.currentTime = 0
  void clip.play().catch(() => {
    // A restored preference cannot override a browser's autoplay policy.
  })
}

function sync(button: HTMLButtonElement) {
  button.setAttribute('aria-pressed', String(enabled))
  button.title = enabled ? 'Mute sound effects' : 'Enable sound effects'
}

function bindButton() {
  const button = document.querySelector<HTMLButtonElement>('#sound')
  if (!button || button.dataset.bound) return
  button.dataset.bound = 'true'
  button.hidden = false
  sync(button)
  button.addEventListener('click', () => {
    enabled = !enabled
    setPref('sound', enabled ? 'on' : 'off')
    sync(button)
    if (enabled) playSound('select')
    else stopSound()
  })
}

export function mountSound() {
  bindButton()
  if (listening) return
  listening = true
  // Every route swap renders a new masthead, and sounds may already be on.
  document.addEventListener('astro:after-swap', bindButton)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopSound()
  })
  document.addEventListener('click', (event) => {
    if (!enabled || !(event.target instanceof Element)) return
    const button = event.target.closest('button,summary')
    if (!button || button.matches(':disabled')) return
    if (button.matches('#ask')) playSound('terminal')
    else if (button.matches('.aperture,.film button,.flip button,.role-next')) playSound('projector')
    else if (button.matches('.quick-trigger,.chrono-point,.read-slip,[data-open-chrono],.pass-switch,summary')) playSound('paper')
    else if (button.matches('[role=tab],[data-choice],#more,.bench-tabs button')) playSound('select')
  }, {capture:true})
}
