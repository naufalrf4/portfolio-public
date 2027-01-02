import { analyticsEvent, linkTarget, pageName, telemetryAllowed } from '@/features/telemetry/policy';
import { getBrowserTimezone } from './submission-context';

let session: string | undefined;

function send(eventType: 'pageview' | 'click', entityType: string, entityId?: string) {
  if (!telemetryAllowed(document.body.dataset.telemetry, location.hostname, navigator as Navigator & { globalPrivacyControl?: boolean })) return;
  if (!session && typeof crypto.randomUUID === 'function') session = 'public-' + crypto.randomUUID();
  const payload = analyticsEvent({
    page: pageName(location.pathname),
    eventType,
    entityType,
    entityId,
    userSession: session,
    timezone: getBrowserTimezone(),
  });
  if (!payload) return;
  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => {});
}

export function trackConversion(
  action: 'contact' | 'booking' | 'guestbook' | 'chat',
  result: 'success',
) {
  if (result === 'success') send('click', action + '_conversion');
}

export function trackPageView() {
  send('pageview', 'page');
}

const buttons = [
  ['.quick-trigger', 'profile'],
  ['#more', 'menu'],
  ['#ask', 'assistant'],
  ['#booking-tab', 'booking'],
  ['#message-tab', 'message'],
  ['.chrono-point', 'milestone'],
  ['.film button', 'gallery'],
  ['#sound', 'sound'],
] as const;

export function trackClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest('a[href], button');
  if (control instanceof HTMLAnchorElement) {
    if (!control.getAttribute('href') || control.getAttribute('href')?.startsWith('#')) return;
    const id = linkTarget(control, location.origin);
    if (id) send('click', control.origin === location.origin ? 'link' : 'outbound_link', id);
  } else if (control instanceof HTMLButtonElement) {
    const match = buttons.find(([selector]) => control.matches(selector));
    if (match) send('click', 'button', match[1]);
  }
}
