export function getPref(key: string) {
  try { return localStorage.getItem('archive:' + key) } catch { return null }
}
export function setPref(key: string, value: string) {
  try { localStorage.setItem('archive:' + key, value) } catch {
    // Storage may be blocked. The current session remains usable.
  }
}
