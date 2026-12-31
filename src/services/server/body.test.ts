import { expect, test } from 'bun:test'
import { readBody } from './body'

function post(body: BodyInit) {
  return new Request('https://example.org/', { method: 'POST', body })
}

async function expectRejected(promise: Promise<unknown>, errorType: new (...args: never[]) => Error) {
  try {
    await promise
    throw new Error('Expected the promise to reject')
  } catch (error) {
    expect(error).toBeInstanceOf(errorType)
  }
}

test('form and JSON limits count bytes even without a Content-Length', async () => {
  expect(await readBody(post('é'), 2)).toBe('é')
  await expectRejected(readBody(post('é'), 1), RangeError)
  await expectRejected(readBody(post(new Uint8Array([0xff])), 1), TypeError)
  const request = post('ok')
  request.headers.set('content-length','512')
  await expectRejected(readBody(request, 10), RangeError)
})
