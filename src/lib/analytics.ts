import { getBrowserTimezone } from './submission-context';

const SESSION_KEY = 'public_analytics_session';

function getSessionId(): string {
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const next = 'public-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    window.localStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return 'public-session';
  }
}

function cleanUrl(value: string): string {
  try {
    const url = new URL(value, document.baseURI);
    if (!['http:', 'https:'].includes(url.protocol)) return url.protocol;
    return url.origin + url.pathname;
  } catch {
    return '';
  }
}

// A link's text, accessible name or tracking ID can itself contain a signed URL.
function cleanLabel(value: string): string {
  return value.replace(/\S+/g, (word) => {
    if (/^(?:https?:\/\/|\/\/|mailto:|tel:|data:)\S/i.test(word)) return cleanUrl(word);
    // Human labels can contain "C#.NET", "Issue #42" or "Data: ...".
    if (/^#\d+$/.test(word)) return word;
    if (/^(?:\.{0,2}\/|[?#])|\.\w+[?#]|[?&][^?#&=]+=|\/[\w.-]+[?#]\S/.test(word)) {
      return word.split(/[?#]|&(?=guestbook_|x-amz-|x-goog-|signature=)/i, 1)[0];
    }
    return word;
  });
}

function sendAnalytics(event: {
  eventType: string;
  entityType: string;
  entityId: string;
  data?: { url: string; label?: string; title?: string };
}): void {
  const body = JSON.stringify({
    ...event,
    page: window.location.pathname,
    userSession: getSessionId(),
    timezone: getBrowserTimezone(),
  });

  fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
    referrerPolicy: 'no-referrer',
  }).catch(() => {});
}

export function trackConversion(entityType: string, entityId: string): void {
  if (typeof window === 'undefined') return;
  sendAnalytics({ eventType: 'click', entityType, entityId: cleanLabel(entityId) || entityType });
}

let lastTrackedPage = '';

export function trackPageView(): void {
  const page = window.location.pathname;
  if (page === lastTrackedPage) return;
  lastTrackedPage = page;
  sendAnalytics({
    eventType: 'pageview',
    entityType: 'page',
    entityId: page,
    data: { title: cleanLabel(document.title), url: cleanUrl(window.location.href) },
  });
}

export function trackClick(event: MouseEvent): void {
  if (!(event.target instanceof Element)) return;
  const target = event.target.closest<HTMLElement>('[data-analytics-button], a[href]');
  if (!target) return;
  const anchor =
    target instanceof HTMLAnchorElement && !target.hasAttribute('data-analytics-button')
      ? target
      : null;
  if (anchor && (!anchor.getAttribute('href') || anchor.protocol === 'javascript:')) return;

  const { dataset } = target;
  const href = anchor ? cleanUrl(anchor.href) : '';
  const name = target.getAttribute('aria-label') || target.textContent?.trim();
  const fallback = anchor ? href || 'link' : name || 'button';
  const entityType = anchor ? (anchor.target === '_blank' ? 'outbound_link' : 'link') : 'button';
  sendAnalytics({
    eventType: dataset.eventType || 'click',
    entityType: dataset.entityType || entityType,
    entityId: cleanLabel(dataset.entityId || fallback) || entityType,
    data: {
      label: cleanLabel(dataset.entityLabel || name || fallback),
      url: cleanUrl(dataset.entityUrl || anchor?.href || window.location.href),
    },
  });
}
