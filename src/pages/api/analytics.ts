import type { APIRoute } from 'astro';
import { analyticsEvent } from '@/features/telemetry/policy';
import { buildSubmissionProxyHeaders } from '@/lib/submission-context';
import { adminApiUrl } from '@/services/server/config';
import { readBody } from '@/services/server/body';
import { fetchUpstream } from '@/services/server/upstream';

function failure(status: number) {
  return Response.json({ success: false, error: { message: 'Analytics event not accepted.' } }, { status });
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return failure(415);
  let input: unknown;
  try {
    input = JSON.parse(await readBody(request, 2048));
  } catch (error) {
    return failure(error instanceof RangeError ? 413 : 400);
  }
  const payload = analyticsEvent(input);
  if (!payload) return failure(400);
  const headers = buildSubmissionProxyHeaders({
    request, sourcePath: payload.page, timezone: payload.timezone, clientAddress,
  });
  headers.delete('user-agent');
  headers.delete('accept-language');
  try {
    const response = await fetchUpstream(adminApiUrl + '/api/v1/public/analytics', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers,
      signal: AbortSignal.timeout(4000),
    });
    // Cloudflare replaces 502 and 504 bodies, so every upstream fault is a 503.
    if (!response.ok) return failure(response.status >= 500 ? 503 : response.status);
    const result = await response.json();
    if (result?.success !== true || typeof result.data?.id !== 'string') return failure(503);
    return Response.json({ success: true, data: { id: result.data.id } });
  } catch {
    return failure(503);
  }
};
