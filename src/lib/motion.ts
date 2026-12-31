export function reducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'quiet' || matchMedia('(prefers-reduced-motion: reduce)').matches
}
