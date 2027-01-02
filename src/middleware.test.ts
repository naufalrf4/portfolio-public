import { expect, it } from 'bun:test'
import { onRequest } from './middleware'
import { siteUrl } from './services/server/config'

it('sends the www address to the main one, already cleaned', async () => {
  const { protocol, host } = new URL(siteUrl)
  const visit = async (path: string) => {
    const url = new URL(`${protocol}//www.${host}${path}`)
    const response = await onRequest({ request: new Request(url), url } as Parameters<typeof onRequest>[0], async () => new Response('page')) as Response
    return [response.status, response.headers.get('location')]
  }
  expect(await visit('/')).toEqual([301, `${siteUrl}/`])
  expect(await visit('/blogs/')).toEqual([301, `${siteUrl}/publications`])
  expect(await visit('/api/cv?download=1')).toEqual([301, `${siteUrl}/api/cv?download=1`])
})
