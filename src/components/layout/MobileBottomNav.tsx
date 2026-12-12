import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal, X, ExternalLink } from 'lucide-react';
import { NAV_ITEMS, OTHER_LINKS } from '../../lib/constants';
import { useAstroPathname } from '../../lib/useAstroPathname';
import { cn } from '../../lib/utils';

interface MobileBottomNavProps {
  currentPath: string;
}

const itemStyle =
  'relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-lg py-1 text-[0.6875rem] leading-tight font-medium [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-teal';
const activeStyle =
  'text-text-primary before:absolute before:-top-1.5 before:h-0.5 before:w-6 before:rounded-full before:bg-teal';

export function MobileBottomNav({ currentPath }: MobileBottomNavProps) {
  const pathname = useAstroPathname(currentPath);
  const menu = useRef<HTMLDialogElement>(null);
  const [otherOpen, setOtherOpen] = useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');
  const otherActive = OTHER_LINKS.some((link) => !link.external && isActive(link.href));

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const close = () => menu.current?.close();
    desktop.addEventListener('change', close);
    document.addEventListener('astro:before-swap', close);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('astro:before-swap', close);
    };
  }, []);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-[1fr_1fr_1.05fr_1.4fr_1.05fr_1fr] gap-0.5 rounded-xl border border-line bg-bg-card px-0.5 py-1.5 shadow-lg">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <a
              key={href}
              href={href}
              className={cn(itemStyle, active ? activeStyle : 'text-text-secondary hover:text-text-primary')}
              aria-current={active ? 'page' : undefined}
              aria-label={label}
              data-entity-type="mobile_nav_link"
              data-entity-id={href}
              data-entity-label={label}
              data-entity-url={href}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 2} className={active ? 'text-teal' : undefined} />
              {label}
            </a>
          );
        })}

        <button
          type="button"
          onClick={() => {
            menu.current?.showModal();
            setOtherOpen(true);
          }}
          data-analytics-button
          data-entity-type="mobile_nav_other_toggle"
          data-entity-id="other-links-toggle"
          data-entity-label={otherOpen ? 'Close other links' : 'Open other links'}
          className={cn(itemStyle, otherOpen || otherActive ? activeStyle : 'text-text-secondary hover:text-text-primary')}
          aria-label="Other links"
          aria-haspopup="dialog"
          aria-controls="mobile-other-links"
          aria-expanded={otherOpen}
        >
          <MoreHorizontal size={20} className={otherActive ? 'text-teal' : undefined} />
          Other
        </button>
      </div>

      <dialog
        ref={menu}
        id="mobile-other-links"
        aria-labelledby="mobile-other-title"
        onClose={() => setOtherOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-x-2 top-auto bottom-[max(0.5rem,env(safe-area-inset-bottom))] mx-auto max-h-[90dvh] w-auto max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-line bg-bg-card text-text-primary shadow-lg backdrop:bg-[var(--surface-scrim)]"
      >
        <div className="p-2">
          <div className="mb-1 flex items-center justify-between border-b border-line pb-1 pl-3">
            <span id="mobile-other-title" className="text-sm font-semibold">Other Links</span>
            <button
              type="button"
              aria-label="Close other links"
              onClick={() => menu.current?.close()}
              data-analytics-button
              data-entity-type="mobile_nav_close"
              data-entity-id="other-links-menu"
              data-entity-label="Close other links menu"
              className="grid size-11 place-items-center rounded-lg text-text-secondary hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-teal"
            >
              <X size={18} />
            </button>
          </div>
          {OTHER_LINKS.map(({ href, label, icon: Icon, external }) => (
            <a
              key={href}
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              aria-current={!external && isActive(href) ? 'page' : undefined}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-teal aria-[current=page]:bg-bg-elevated aria-[current=page]:font-semibold"
              onClick={() => menu.current?.close()}
              data-entity-type={external ? 'mobile_nav_external' : 'mobile_nav_internal'}
              data-entity-id={label}
              data-entity-label={label}
              data-entity-url={href}
            >
              <Icon size={20} />
              <span className="flex-1">{label}</span>
              {external && <ExternalLink size={14} className="text-text-secondary" />}
            </a>
          ))}
        </div>
      </dialog>
    </nav>
  );
}
