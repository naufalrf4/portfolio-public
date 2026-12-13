import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RotateCw } from 'lucide-react';
import { ThreeDCard } from '@/components/ui/ThreeDCard';
import { cn } from '@/lib/utils';

interface HeroFlipCardProps {
  fullName: string;
  role: string | undefined;
  avatarUrl: string;
  onImageError: () => void;
}

const whoami = 'whoami';
const identity = 'cat ~/identity.txt';
const photo = 'feh ~/photo.jpg';
const identityStart = whoami.length + 1;
const photoStart = identityStart + identity.length + 1;

function Prompt({ command, count }: { command: string; count: number }) {
  return (
    <div className={cn('text-text-primary', count < 0 && 'invisible')}>
      <span className="font-semibold text-teal">nopal:~$ </span>
      {command.slice(0, Math.max(0, count))}
      {count <= command.length && (
        <span aria-hidden className="ml-1 inline-block h-[1em] w-[0.56em] bg-teal align-[-0.15em] motion-safe:animate-pulse" />
      )}
    </div>
  );
}

export function HeroFlipCard({ fullName, role, avatarUrl, onImageError }: HeroFlipCardProps) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [manualFace, setManualFace] = useState<'photo' | 'terminal' | null>(null);
  const [toggleFocused, setToggleFocused] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const portrait = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // The server-rendered image may finish before the React island hydrates.
    if (!portrait.current?.complete) return;
    if (portrait.current.naturalWidth) setLoaded(true);
    else onImageError();
  }, [avatarUrl, onImageError]);
  const end = photoStart + (avatarUrl ? photo.length : 0);
  const progress = manualFace ? end : step;
  const flipped = !!avatarUrl && (manualFace === 'photo' ||
    (!manualFace && !reduced && loaded && step > end));

  useEffect(() => {
    if (reduced) {
      setStep(end);
      return;
    }
    if (manualFace || step > end || (toggleFocused && step === end)) return;
    const pause = step === end ? 700 : step === 0 || step === whoami.length || step === photoStart - 1 ? 450 : 95;
    const timer = window.setTimeout(() => setStep(step + 1), pause);
    return () => window.clearTimeout(timer);
  }, [step, end, manualFace, reduced, toggleFocused]);

  return (
    <ThreeDCard maxTilt={5} glare={false} className="mx-auto w-full max-w-[360px] [overflow-wrap:anywhere]">
      <div className={cn(
        'grid rounded-2xl shadow-[var(--shadow-raised-lg)] [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out',
        flipped && '[transform:rotateY(180deg)]'
      )}>
        <div
          aria-hidden={flipped}
          className="col-start-1 row-start-1 flex min-w-0 min-h-[min(420px,95vw)] md:min-h-[min(480px,40vw)] flex-col overflow-hidden rounded-2xl border border-line bg-bg [backface-visibility:hidden]"
        >
          <div className="flex h-10 items-center gap-1.5 border-b border-line/60 bg-bg-elevated/50 px-3">
            <span className="size-2 rounded-full bg-[var(--error)]" />
            <span className="size-2 rounded-full bg-amber" />
            <span className="size-2 rounded-full bg-green" />
            <span className="ml-2 font-mono text-xs text-text-secondary">nopal: ~</span>
          </div>
          <div aria-hidden className="flex flex-1 flex-col gap-2 p-4 font-mono text-xs leading-[1.8] text-text-secondary sm:p-5 sm:text-[13px]">
            <div>
              <Prompt command={whoami} count={progress} />
              <div className={progress < identityStart ? 'invisible' : ''}>visitor</div>
            </div>
            <div>
              <Prompt command={identity} count={progress - identityStart} />
              <div className={cn('mt-1', progress < photoStart && 'invisible')}>
                <strong className="block text-teal">{fullName}</strong>
                {role && <div>{role}</div>}
              </div>
            </div>
            <Prompt command={avatarUrl ? photo : ''} count={avatarUrl ? progress - photoStart : Math.min(0, progress - photoStart)} />
          </div>
          <span className="sr-only">{[fullName, role].filter(Boolean).join(', ')}</span>
        </div>
        {avatarUrl && (
          <div
            aria-hidden={!flipped}
            className="relative col-start-1 row-start-1 overflow-hidden rounded-2xl border border-line-hover bg-bg-card [backface-visibility:hidden] [transform:rotateY(180deg)]"
          >
            <img
              ref={portrait}
              src={avatarUrl}
              alt={fullName}
              fetchPriority="high"
              onLoad={() => setLoaded(true)}
              onError={onImageError}
              className="absolute inset-0 h-full w-full object-cover object-[center_25%]"
            />
            <div className="absolute inset-x-0 bottom-0 border-l-4 border-teal bg-bg/95 px-4 py-3">
              <p className="font-display text-lg font-bold text-text-primary">{fullName}</p>
              {role && <p className="font-mono text-xs text-teal">{role}</p>}
            </div>
          </div>
        )}
      </div>
      {avatarUrl && (
        <button
          type="button"
          disabled={!loaded}
          onFocus={() => setToggleFocused(true)}
          onBlur={() => setToggleFocused(false)}
          onClick={() => setManualFace(flipped ? 'terminal' : 'photo')}
          className="disabled:invisible absolute inset-0 flex cursor-pointer items-start justify-end rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal"
          aria-label={flipped ? 'Show terminal' : 'Show profile photo'}
        >
          <span className={cn('m-1 flex items-center gap-1.5 rounded-lg px-3 py-2 font-mono text-xs text-text-primary', flipped && 'bg-bg/90')}>
            <RotateCw size={14} aria-hidden />
            {flipped ? 'Terminal' : 'Photo'}
          </span>
        </button>
      )}
    </ThreeDCard>
  );
}
