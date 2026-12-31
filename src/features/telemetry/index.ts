import { trackClick, trackPageView } from '@/lib/analytics';

let mounted = false;

export function mountTelemetry() {
  if (mounted) return;
  mounted = true;
  let body: HTMLElement | undefined;
  function view() {
    if (body === document.body) return;
    body = document.body;
    trackPageView();
  }
  view();
  document.addEventListener('astro:page-load', view);
  document.addEventListener('click', trackClick, { capture: true, passive: true });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) trackPageView();
  });
}
