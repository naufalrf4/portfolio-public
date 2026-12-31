export async function readBody(request: Request, limit: number): Promise<string> {
  if (Number(request.headers.get('content-length')) > limit) throw new RangeError('Payload too large')
  if (!request.body) return ''
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let length = 0
  let body = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) return body + decoder.decode()
      length += value.byteLength
      if (length > limit) throw new RangeError('Payload too large')
      body += decoder.decode(value, { stream: true })
    }
  } catch (error) {
    void reader.cancel().catch(() => {})
    throw error
  } finally {
    reader.releaseLock()
  }
}
