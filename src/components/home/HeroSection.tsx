import React, { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { cn, formatMonthYear } from '@/lib/utils';
import { filterPublicSocialLinks } from '@/lib/social-links';
import {
  Github,
  Linkedin,
  Twitter,
  Mail,
  Clock,
  Download,
  ArrowRight,
  Instagram,
  Youtube,
} from 'lucide-react';
import { Button } from '@/components/shared/Button';
import { ResponsiveModal } from '@/components/shared/ResponsiveModal';
import { HeroFlipCard } from './HeroFlipCard';
import type { AboutData, Project } from '@/types';

interface HeroSectionProps {
  about: AboutData;
  featuredProjects: Project[];
}

const socialIcons: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
  instagram: Instagram,
  youtube: Youtube,
  email: Mail,
};

export function HeroSection({ about, featuredProjects }: HeroSectionProps) {
  const [isIntroOpen, setIsIntroOpen] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState('');
  const avatarUrl = about.avatarUrl?.trim() || '';
  const portrait = failedAvatar === avatarUrl ? '' : avatarUrl;
  const realRoles = (about.roles ?? []).map((role) => role.trim()).filter(Boolean);
  const socialLinks = filterPublicSocialLinks(about.socialLinks);
  const heroBio = about.shortBio?.trim() || about.bio?.trim();
  const resumeUrl = about.resumeUrl?.trim() || '';
  const workExperience = (about.experience ?? [])
    .filter((item) => item.type?.trim().toLowerCase() === 'work')
    .sort((left, right) => right.startDate.localeCompare(left.startDate))
    .slice(0, 3);
  const highlights = (featuredProjects ?? []).slice(0, 3);
  const fullName = about.fullName?.trim() || 'Naufal Rizqullah Firdaus';
  const firstName = fullName.split(' ')[0];

  const hero = useRef<HTMLElement>(null);
  const visible = useInView(hero);
  const reduced = useReducedMotion();
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (realRoles.length < 2 || reduced || !visible || isIntroOpen) return;
    const timer = window.setInterval(() => setCycle(index => index + 1), 4000);
    return () => window.clearInterval(timer);
  }, [realRoles.length, reduced, visible, isIntroOpen]);

  return (
    <section ref={hero} data-scene="terrain" className="relative">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="hero-dot-grid absolute inset-0" />
        <div className="hero-glow-a absolute left-[8%] top-[10%] size-[36vh] rounded-full" />
        <div className="hero-glow-b absolute bottom-[8%] right-[8%] size-[30vh] rounded-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-bg/80 via-bg/40 to-transparent" />
      </div>
      <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 py-6 sm:px-6 md:min-h-[min(48rem,calc(100svh-5rem))] md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] md:gap-8 md:py-16 lg:gap-16 lg:px-8">
        <div className="homepage-reveal min-w-0 [overflow-wrap:anywhere]">
          <h1 className="font-display text-[clamp(2.9rem,7.3vw,6.6rem)] font-bold leading-[1.02] tracking-[-0.06em] text-text-primary">
            Hi, I’m {firstName}<span className="sr-only">{fullName.slice(firstName.length)}</span><span className="text-teal">.</span>
          </h1>
          {realRoles.length > 0 && (
            <p className="mt-4 grid font-display text-xl font-semibold leading-tight text-teal md:text-2xl lg:text-3xl">
              {realRoles.map((role, index) => {
                const active = index === cycle % realRoles.length;
                return (
                  <span
                    key={role + index}
                    aria-hidden={!active}
                    className={cn('col-start-1 row-start-1 motion-safe:transition-all motion-safe:duration-500',
                      active ? 'opacity-100' : 'pointer-events-none translate-y-1 select-none opacity-0')}
                  >
                    {role}
                  </span>
                );
              })}
            </p>
          )}
          <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-text-secondary md:mt-5 md:text-lg">
            {heroBio || 'I build web apps and connected devices. For SIMONAIR, I wired up aquarium sensors and built the dashboard researchers use to track water quality.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2 md:mt-8 md:gap-3">
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => setIsIntroOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isIntroOpen}
              data-analytics-button
              data-entity-type="hero_intro_open"
              data-entity-id="hero-intro-modal"
              data-entity-label="30-second intro"
              className="group min-h-[44px] px-3 py-2.5 text-sm text-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:px-7 md:py-3 md:text-base"
            >
              <Clock
                className="mr-1.5 shrink-0 transition-transform duration-300 ease-out group-hover:scale-105 md:mr-2"
                size={16}
                aria-hidden="true"
              />
              Meet me in 30 seconds
            </Button>
            {resumeUrl && (
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line-hover bg-bg-elevated px-2 py-2.5 text-sm font-medium text-text-primary transition-all duration-300 ease-out hover:-translate-y-0.5 hover:text-teal active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:px-3 md:py-3 md:text-base"
              >
                <Download
                  className="mr-1.5 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 md:mr-2"
                  size={16}
                  aria-hidden="true"
                />
                View CV
              </a>
            )}
          </div>
        </div>

        <div className="homepage-reveal-soft flex min-w-0 flex-col items-center gap-2 md:col-start-2 md:row-start-1 md:gap-4 md:pl-4">
          <HeroFlipCard
            key={portrait}
            fullName={fullName}
            role={realRoles.length ? realRoles[cycle % realRoles.length] : undefined}
            avatarUrl={portrait}
            onImageError={() => setFailedAvatar(avatarUrl)}
          />
          {socialLinks.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {socialLinks.slice(0, 5).map((link) => {
                const Icon = socialIcons[link.platform.toLowerCase()] || Mail;
                return (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid size-11 place-items-center rounded-lg border border-line bg-bg/70 text-text-secondary transition-colors hover:border-line-hover hover:bg-bg-elevated hover:text-teal focus-visible:outline-2 focus-visible:outline-teal"
                    aria-label={link.platform}
                  >
                    <Icon size={18} />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ResponsiveModal
        isOpen={isIntroOpen}
        onClose={() => setIsIntroOpen(false)}
        title="About me"
        titleId="hero-intro-modal-title"
        desktopWidthClassName="max-w-4xl"
        closeLabel="Close 30-second intro"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {resumeUrl ? (
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-bg-elevated px-3 py-2.5 text-sm font-medium text-text-primary transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-line-hover hover:text-teal active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card md:text-base"
              >
                <Download
                  className="mr-2 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
                  size={16}
                  aria-hidden="true"
                />
                View CV
              </a>
            ) : null}
            <a
              href="/about"
              className="group inline-flex min-h-[44px] items-center justify-center rounded-lg border border-transparent bg-teal px-3 py-2.5 text-sm font-semibold text-on-accent transition-all duration-300 ease-out hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_8px_24px_-8px_var(--teal-glow)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card md:text-base"
            >
              Full profile
              <ArrowRight
                className="ml-2 shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1"
                size={16}
                aria-hidden="true"
              />
            </a>
          </div>
        }
      >
        <div className="space-y-4 [overflow-wrap:anywhere]">
          <section className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-5">
            <div className="aspect-square overflow-hidden rounded-full border border-line bg-bg-elevated">
              {portrait ? (
                <img
                  src={portrait}
                  alt={fullName}
                  onError={() => setFailedAvatar(avatarUrl)}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  role="img"
                  className="flex h-full w-full items-center justify-center font-display text-4xl font-bold text-teal"
                  aria-label="Profile photo not available"
                >
                  {fullName.charAt(0)}
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <p className="font-display text-lg font-semibold leading-tight text-text-primary md:text-xl">
                {fullName}
              </p>
              {realRoles.length > 0 && (
                <p className="text-sm leading-relaxed text-text-secondary">{realRoles[0]}</p>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary md:text-sm">
                {about.availabilityStatus ? (
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-2 w-2 rounded-full',
                        about.availabilityStatus === 'available'
                          ? 'bg-teal'
                          : about.availabilityStatus === 'busy'
                            ? 'bg-amber'
                            : 'bg-text-tertiary'
                      )}
                    />
                    {about.availabilityStatus === 'available'
                      ? 'Available for projects'
                      : about.availabilityStatus === 'busy'
                        ? 'Limited availability'
                        : 'Not available'}
                  </span>
                ) : null}
              </div>

            </div>
            {(heroBio || about.tagline) && (
              <p className="col-span-full text-sm leading-relaxed text-text-primary md:text-base">
                {heroBio || about.tagline}
              </p>
            )}
          </section>

          {highlights.length > 0 ? (
            <section aria-labelledby="hero-intro-work-title">
              <h4
                id="hero-intro-work-title"
                className="mb-3 font-mono text-xs font-medium uppercase tracking-wider text-text-secondary"
              >
                Selected work
              </h4>
              <div className="grid gap-4 sm:grid-cols-3">
                {highlights.map((project) => (
                  <a
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className="group flex min-w-0 items-start gap-3 rounded-lg sm:block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card"
                  >
                    {(project.imageUrl || project.images?.[0]?.url) && (
                      <img
                        src={project.imageUrl || project.images?.[0]?.url}
                        alt=""
                        className="mb-2 aspect-[16/9] w-[32%] shrink-0 sm:w-full rounded-lg border border-line object-cover object-top"
                        onError={event => { event.currentTarget.hidden = true; }}
                      />
                    )}
                    <div>
                      <h5 className="font-display text-sm font-semibold text-text-primary transition-colors group-hover:text-teal md:text-base">
                        {project.title}
                      </h5>
                      <p className="mt-1 text-sm leading-snug text-text-secondary">
                        {project.summary}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          ) : null}

          {workExperience.length > 0 ? (
            <section aria-labelledby="hero-intro-experience-title">
              <h4
                id="hero-intro-experience-title"
                className="mb-3 font-mono text-xs font-medium uppercase tracking-wider text-text-secondary"
              >
                Experience
              </h4>
              <ul className="space-y-2">
                {workExperience.map((item) => (
                  <li
                    key={`${item.organization}-${item.title}-${item.startDate}`}
                    className="grid gap-1 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"
                  >
                    <span className="font-mono text-xs text-text-secondary">
                      {formatMonthYear(item.startDate)} –{' '}
                      {item.endDate ? formatMonthYear(item.endDate) : 'Present'}
                    </span>
                    <span className="text-sm leading-relaxed text-text-primary">
                      <strong>{item.title}</strong>
                      {item.organization ? ` · ${item.organization}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {(about.skills?.length ?? 0) > 0 ? (
            <section aria-labelledby="hero-intro-skills-title">
              <h4
                id="hero-intro-skills-title"
                className="mb-3 font-mono text-xs font-medium uppercase tracking-wider text-text-secondary"
              >
                Tools and skills
              </h4>
              <ul className="flex flex-wrap gap-2">
                {about.skills.slice(0, 8).map((skill) => (
                  <li
                    key={skill.name}
                    className="rounded-full border border-line px-3 py-1.5 font-mono text-[11px] text-text-secondary md:text-xs"
                  >
                    {skill.name}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {realRoles.length === 0 &&
          workExperience.length === 0 &&
          highlights.length === 0 &&
          (about.skills?.length ?? 0) === 0 ? (
            <p className="rounded-xl border border-line bg-bg-elevated p-4 text-sm text-text-secondary">
              I’m still adding profile details. The full profile has the latest information.
            </p>
          ) : null}
        </div>
      </ResponsiveModal>
    </section>
  );
}
