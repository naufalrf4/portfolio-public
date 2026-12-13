import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { MessageCircle, X } from 'lucide-react';
import { ChatWindow } from './ChatWindow';
import { useAstroPathname } from '@/lib/useAstroPathname';

const WIDGET_STATE_KEY = 'portfolio-chat-widget-open';
const launcher = cn(
  'fixed z-[60] size-14 items-center justify-center rounded-full bg-teal text-on-accent',
  'shadow-[0_8px_24px_-8px_var(--teal-glow)] hover:shadow-[0_12px_32px_-8px_var(--teal-glow)]',
  'motion-safe:transition-transform motion-safe:hover:scale-105 motion-safe:active:scale-95',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal'
);

interface ChatWidgetProps {
  currentPath: string;
}

export function ChatWidget({ currentPath }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const pathname = useAstroPathname(currentPath);

  const fullPage = pathname === '/ai-chatbot' || pathname === '/ai-chatbot/';

  useEffect(() => {
    setReady(true);
    const desktop = window.matchMedia('(min-width: 64rem)');
    function syncWidget() {
      if (fullPage || !desktop.matches) {
        setIsOpen(false);
        sessionStorage.removeItem(WIDGET_STATE_KEY);
      } else {
        setIsOpen(sessionStorage.getItem(WIDGET_STATE_KEY) === 'true');
      }
    }
    syncWidget();
    desktop.addEventListener('change', syncWidget);
    return () => desktop.removeEventListener('change', syncWidget);
  }, [fullPage]);

  const handleToggle = useCallback(() => {
    if (isOpen) {
      setIsOpen(false);
      sessionStorage.removeItem(WIDGET_STATE_KEY);
    } else {
      setIsOpen(true);
      sessionStorage.setItem(WIDGET_STATE_KEY, 'true');
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    sessionStorage.removeItem(WIDGET_STATE_KEY);
  }, []);

  if (fullPage) {
    return null;
  }

  return (
    <>
      <a
        href="/ai-chatbot"
        aria-label="Open AI Assistant"
        className={cn(launcher, 'bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 flex md:bottom-6 md:right-6 lg:hidden')}
      >
        <MessageCircle size={24} aria-hidden />
      </a>
      <button
        type="button"
        onClick={handleToggle}
        disabled={!ready}
        className={cn(launcher, 'bottom-6 right-6 hidden lg:flex disabled:invisible')}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close chat' : 'Open chat'}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={cn(
              'fixed z-[60] bottom-24 right-6 hidden w-96 h-[min(500px,calc(100dvh-7rem))] lg:block'
            )}
          >
            <ChatWindow onClose={handleClose} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
