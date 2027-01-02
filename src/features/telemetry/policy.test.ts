import { afterEach, expect, mock, spyOn, test } from 'bun:test';
import type { APIContext } from 'astro';
import { buildSubmissionProxyHeaders } from '@/lib/submission-context';
import { POST } from '@/pages/api/analytics';
import { analyticsEvent, linkTarget, pageName, telemetryAllowed } from './policy';

const origin = 'https://portfolio.example';
const marker = 'private-marker';
const referer = origin + '/?guestbook_token=' + marker + '#guestbook';
const pageview = { eventType: 'pageview', page: '/', entityType: 'page' };

afterEach(() => mock.restore());

test('tracking uses stable route names and known destinations only', () => {
  expect(pageName('/projects/' + marker)).toBe('/projects/[slug]');
  expect(pageName('/publications/' + marker)).toBe('/publications/[id]');
  expect(pageName('/auth/error')).toBeUndefined();
  expect(pageName('/api/auth/guestbook-callback')).toBeUndefined();
  expect(pageName('/404/' + marker)).toBeUndefined();
  expect(linkTarget(new URL(referer), origin)).toBe('/');
  expect(linkTarget(new URL('mailto:' + marker + '@example.test'), origin)).toBe('email');
  expect(linkTarget(new URL('https://github.com/' + marker + '?signature=abc'), origin)).toBe('github.com');
  expect(linkTarget(new URL('https://' + marker + '.example/file'), origin)).toBe('external');
  expect(linkTarget(new URL('data:text/plain,' + marker), origin)).toBeUndefined();
});

test('events leave the configured site only, and not for visitors who opted out', () => {
  expect(telemetryAllowed('portfolio.example', 'portfolio.example', { doNotTrack: null })).toBe(true);
  expect(telemetryAllowed('portfolio.example', 'preview.pages.dev', {})).toBe(false);
  expect(telemetryAllowed('portfolio.example', 'localhost', {})).toBe(false);
  expect(telemetryAllowed(undefined, 'portfolio.example', {})).toBe(false);
  expect(telemetryAllowed('portfolio.example', 'portfolio.example', { doNotTrack: '1' })).toBe(false);
  expect(telemetryAllowed('portfolio.example', 'portfolio.example', { globalPrivacyControl: true })).toBe(false);
});

test('only explicit dimensions, canonical timezones and random session IDs survive', () => {
  const userSession = 'public-' + crypto.randomUUID();
  const payload = { ...pageview, userSession, timezone: 'America/New_York' };
  expect(analyticsEvent(payload)).toEqual({ ...payload, entityId: '/' });
  const click = { eventType: 'click', page: '/contact', entityType: 'button' };
  expect(analyticsEvent({ ...click, entityId: marker })).toBeUndefined();
  expect(analyticsEvent({ ...click, entityId: 'booking' })?.entityId).toBe('booking');
  expect(analyticsEvent({ ...click, entityType: 'booking_conversion', entityId: marker })?.entityId)
    .toBe('booking_conversion');
  expect(analyticsEvent({ ...payload, page: '/?' + marker })).toBeUndefined();
  expect(analyticsEvent({ ...payload, timezone: marker })?.timezone).toBeUndefined();
  expect(analyticsEvent({ ...payload, userSession: marker })?.userSession).toBeUndefined();
});

function submit(body: string, type = 'application/json') {
  const request = new Request(origin + '/api/analytics', {
    method: 'POST',
    headers: {
      'Content-Type': type,
      referer,
      cookie: 'session=' + marker,
      'x-forwarded-for': marker,
      'user-agent': marker,
      'accept-language': marker,
    },
    body,
  });
  return POST({ request, clientAddress: '127.0.0.1' } as APIContext);
}

test('the proxy rebuilds payload and forwarding headers even when bypassing browser code', async () => {
  const upstream = spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ success: true, data: { id: 'synthetic-id', extra: marker } }),
  );
  const response = await submit(JSON.stringify({
    ...pageview, entityId: referer, userSession: marker, timezone: 'Asia/Jakarta',
    data: { url: referer, label: marker, title: marker }, token: marker,
  }));
  expect(response.status).toBe(200);
  expect(await response.text()).not.toContain(marker);
  const [, init] = upstream.mock.calls[0];
  const headers = new Headers(init?.headers);
  expect(headers.get('x-portfolio-source-app')).toBe('public-astro');
  expect(headers.get('x-portfolio-source-path')).toBe('/');
  expect(headers.get('x-portfolio-timezone')).toBe('Asia/Jakarta');
  expect(headers.get('x-forwarded-for')).toBe('127.0.0.1');
  expect(headers.has('referer')).toBe(false);
  expect(JSON.stringify([...headers])).not.toContain(marker);
  expect(JSON.parse(String(init?.body))).toEqual({ ...pageview, entityId: '/', timezone: 'Asia/Jakarta' });
});

test('invalid bodies never reach Admin, and an unavailable network remains a failure', async () => {
  const upstream = spyOn(globalThis, 'fetch').mockRejectedValue(new Error(marker));
  expect((await submit('{')).status).toBe(400);
  expect((await submit('x'.repeat(2049))).status).toBe(413);
  expect((await submit('{}', 'text/plain')).status).toBe(415);
  expect((await submit(JSON.stringify({ ...pageview, entityType: marker }))).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
  const response = await submit(JSON.stringify(pageview));
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain(marker);
});

test('only fixed source anchors are preserved on submission proxies', () => {
  const request = new Request(origin, { headers: { referer } });
  for (const sourcePath of ['/#guestbook', '/contact#booking', '/contact?' + marker, '/#' + marker]) {
    const headers = buildSubmissionProxyHeaders({ request, sourcePath });
    expect(headers.get('referer')).toBeNull();
    expect(headers.get('x-portfolio-source-path')).toBe(sourcePath.split(/[?#]private-marker/)[0]);
  }
});
