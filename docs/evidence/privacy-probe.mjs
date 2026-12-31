// Run only against the isolated Node build configured with the loopback stub below.
// A positive sentinel result is a failed privacy gate, never a release pass.
import http from 'node:http';
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:19890';
const sentinel = 'P0_SENTINEL';
let forwarded = false;
const stub = http.createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  if (req.url === '/api/v1/public/analytics') forwarded = body.includes(sentinel);
  res.end('{}');
});
await new Promise((resolve) => stub.listen(19891, '127.0.0.1', resolve));
try {
  const login = await fetch(base + '/api/auth/guestbook-start?callbackUrl=%2F%23guestbook', {
    redirect: 'manual',
  });
  assert.equal(login.status, 302);
  const next = new URL(login.headers.get('location')).searchParams.get('callbackUrl');
  assert.equal(new URL(next, base).searchParams.get('returnTo'), 'https://naufalrf.net/#guestbook');
  const md = await fetch(base, { headers: { Accept: 'text/markdown' } });
  assert.match(md.headers.get('content-type'), /^text\/markdown/);
  const response = await fetch(base + '/api/analytics', {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      page: '/',
      entityId: '/?guestbook_token=' + sentinel,
      data: { url: base + '/?guestbook_token=' + sentinel },
    }),
  });
  assert.equal(response.status, 200);
  console.log('Redirect and Markdown OK. Synthetic credential forwarded:', forwarded);
  assert.equal(
    forwarded,
    false,
    'Privacy gate failed: analytics forwarded the synthetic callback token'
  );
} finally {
  stub.close();
}
