export type Outcome =
  | { ok: true; body: unknown }
  | { ok: false; reason: 'limited' | 'rejected' | 'expired' | 'timeout' | 'unavailable' }

/** Sends one chat request. Rejects only when the caller aborts it. */
export async function post(path: string, body: unknown, limit: number, signal?: AbortSignal): Promise<Outcome> {
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  let late = false
  const timer = window.setTimeout(() => { late = true; cancel() }, limit)
  try {
    const response = await fetch('/api/rag/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
      redirect: 'error',
      signal: controller.signal,
    })
    if (response.ok) return { ok: true, body: await response.json() }
    if (response.status === 429) return { ok: false, reason: 'limited' }
    if (response.status === 409) return { ok: false, reason: 'expired' }
    if ([400, 413, 415].includes(response.status)) return { ok: false, reason: 'rejected' }
    const failure = await response.json().catch(() => null)
    return { ok: false, reason: failure?.error?.code === 'CHAT_TIMEOUT' ? 'timeout' : 'unavailable' }
  } catch (error) {
    if (signal?.aborted) throw error
    return { ok: false, reason: late ? 'timeout' : 'unavailable' }
  } finally {
    window.clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}
