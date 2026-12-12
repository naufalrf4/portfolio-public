import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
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
import { formatMonthYear } from '@/lib/utils';
import { HeroFlipCard } from './HeroFlipCard';
import type { AboutData, Project } from '@/types';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';

interface HeroSectionProps {
  about: AboutData;
  featuredProjects: Project[];
}

const GREETINGS = {
  en: "Hi, I'm",
  ms: 'Hai, saya',
  de: 'Hallo, ich bin',
  nl: 'Hallo, ik ben',
  pl: 'Cześć, jestem',
  cs: 'Ahoj, jsem',
  ro: 'Salut, sunt',
  tr: 'Merhaba, ben',
  sw: 'Habari, mimi ni',
} as const;

const GREETING_KEYS = Object.keys(GREETINGS) as (keyof typeof GREETINGS)[];

const socialIcons: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
  instagram: Instagram,
  youtube: Youtube,
  email: Mail,
};

export function HeroSection({ about, featuredProjects }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [currentRoleIndex, setCurrentRoleIndex] = useState(0);
  const [isRoleVisible, setIsRoleVisible] = useState(true);
  const [isGreetingVisible, setIsGreetingVisible] = useState(true);
  const [isIntroOpen, setIsIntroOpen] = useState(false);

  const realRoles = (about.roles ?? []).map((role) => role.trim()).filter(Boolean);
  const roles = realRoles.length ? realRoles : ['System & Automation Engineer'];
  const socialLinks = filterPublicSocialLinks(about.socialLinks);
  const heroBio =
    about.shortBio?.trim() ||
    about.bio?.trim() ||
    "I like turning messy problems into things that just work. Code, systems, whatever it takes.";
  const resumeUrl = about.resumeUrl?.trim() || '';
  const workExperience = (about.experience ?? [])
    .filter((item) => item.type === 'work')
    .sort((left, right) => right.startDate.localeCompare(left.startDate))
    .slice(0, 3);
  const highlights = (featuredProjects ?? []).slice(0, 3);
  const fullName = about.fullName?.trim() || 'Naufal Rizqullah Firdaus';
  const firstName = fullName.split(' ')[0];
  const reduceMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const contentYRaw = useTransform(scrollYProgress, [0, 1], [0, 32]);
  const contentOpacityRaw = useTransform(scrollYProgress, [0, 1], [1, 0.6]);
  const contentY = reduceMotion ? 0 : contentYRaw;
  const contentOpacity = reduceMotion ? 1 : contentOpacityRaw;

  useEffect(() => {
    const interval = setInterval(() => {
      setIsGreetingVisible(false);
      setTimeout(() => {
        setGreetingIndex((prev) => (prev + 1) % GREETING_KEYS.length);
        setIsGreetingVisible(true);
      }, 460);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (roles.length <= 1) return;

    const interval = setInterval(() => {
      setIsRoleVisible(false);
      setTimeout(() => {
        setCurrentRoleIndex((prev) => (prev + 1) % roles.length);
        setIsRoleVisible(true);
      }, 460);
    }, 3000);

    return () => clearInterval(interval);
  }, [roles.length]);

  return (
    <section
      ref={sectionRef}
      data-scene="terrain"
      className="relative min-h-[100dvh] overflow-hidden"
    >
      {}
      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-7xl flex-col items-stretch px-4 sm:px-6 md:flex-row lg:px-8">
      {}
      <motion.div
        className="relative z-10 order-2 flex w-full flex-col justify-center py-16 md:order-1 md:w-[62%] md:py-24 md:pr-10 lg:pr-16"
        style={{ opacity: contentOpacity }}
      >

        {}
        <motion.h1
          className="mb-6 max-w-3xl font-display text-[clamp(2.75rem,7vw,5.5rem)] font-bold leading-[0.9] tracking-[-0.04em] text-text-primary"
          style={{ y: contentY }}
          initial={reduceMotion ? false : { opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <span
            className={cn(
              'inline-block transition-all duration-500 ease-out',
              isGreetingVisible
                ? 'opacity-100 translate-y-0 blur-0'
                : 'opacity-0 -translate-y-3 blur-[2px]'
            )}
          >
            {GREETINGS[GREETING_KEYS[greetingIndex]]}
          </span>{' '}
          {firstName}
          <span className="text-teal">.</span>
        </motion.h1>

        {}
        <motion.div
          className="mb-6 flex h-10 items-center md:h-12"
          style={{ y: contentY }}
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <p
            className={cn(
              'font-display text-xl font-semibold text-teal transition-all duration-500 ease-out md:text-2xl lg:text-3xl',
              isRoleVisible
                ? 'opacity-100 translate-y-0 blur-0'
                : 'opacity-0 translate-y-3 blur-[2px]'
            )}
          >
            {roles[currentRoleIndex]}
          </p>
        </motion.div>

        {}
        <motion.p
          className="mb-10 max-w-2xl text-base leading-relaxed text-text-secondary md:text-lg lg:text-xl"
          style={{ y: contentY }}
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          {heroBio}
        </motion.p>

        {}
        <motion.div
          className="flex flex-col items-start gap-4"
          style={{ y: contentY }}
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >

          <div className="flex flex-wrap items-center gap-3 md:gap-4">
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
              className="group min-h-[44px] px-5 py-2.5 text-sm text-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:px-7 md:py-3 md:text-base"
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
                className="group inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-bg-elevated px-5 py-2.5 text-sm font-medium text-text-primary transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-line-hover hover:text-teal active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg md:px-7 md:py-3 md:text-base"
              >
                <Download
                  className="mr-1.5 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 md:mr-2"
                  size={16}
                  aria-hidden="true"
                />
                Grab my CV
              </a>
            )}
          </div>

          {}
          {socialLinks.length > 0 && (
            <motion.div
              className="flex items-center gap-2 md:hidden"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              {socialLinks.slice(0, 5).map((link, index) => {
                const Icon = socialIcons[link.platform.toLowerCase()] || Mail;
                return (
                  <a
                    key={index}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-text-secondary transition-all duration-300 hover:border-line-hover hover:bg-bg-card/60 hover:text-teal"
                    aria-label={link.platform}
                  >
                    <Icon size={16} />
                  </a>
                );
              })}
            </motion.div>
          )}
        </motion.div>
      </motion.div>

      {}
      {}
      <div className="pointer-events-auto relative z-10 order-1 flex w-full flex-col items-center justify-center gap-6 border-b border-line/60 bg-bg-elevated/20 px-8 py-8 backdrop-blur-sm md:order-2 md:w-[38%] md:border-b-0 md:border-l md:py-24 lg:w-[32%] lg:px-12">
        {}
        <div className="absolute left-0 top-0 hidden h-full w-[1px] overflow-hidden opacity-30 md:block">
          <div className="h-full w-full bg-[linear-gradient(to_bottom,transparent_50%,var(--border)_50%)] bg-[length:1px_12px]" />
        </div>

        {}
        <motion.div
          className="flex w-full max-w-[240px] justify-center md:max-w-none"
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <HeroFlipCard about={about} />
        </motion.div>

        {}
        {socialLinks.length > 0 && (
          <motion.div
            className="hidden items-center justify-center gap-2 md:flex"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {socialLinks.slice(0, 5).map((link, index) => {
              const Icon = socialIcons[link.platform.toLowerCase()] || Mail;
              return (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-text-secondary transition-all duration-300 hover:border-line-hover hover:bg-bg-card/60 hover:text-teal"
                  aria-label={link.platform}
                >
                  <Icon size={16} />
                </a>
              );
            })}
          </motion.div>
        )}
      </div>
      </div>

      {}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="relative mx-auto h-full w-full max-w-7xl overflow-hidden px-4 sm:px-6 lg:px-8">
          <div className="absolute inset-x-4 inset-y-0 sm:inset-x-6 lg:inset-x-8">
            <div className="hero-dot-grid absolute inset-0" />
            <div className="hero-glow-a absolute left-[10%] top-[12%] h-[24vh] w-[24vh] sm:h-[34vh] sm:w-[34vh] md:h-[42vh] md:w-[42vh] rounded-full" />
            <div className="hero-glow-b absolute bottom-[8%] right-[8%] h-[20vh] w-[20vh] sm:h-[28vh] sm:w-[28vh] md:h-[34vh] md:w-[34vh] rounded-full" />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[var(--bg)] to-transparent" />
      </div>

      {}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 bg-gradient-to-t from-[var(--bg)] to-transparent" />

      <ResponsiveModal
        isOpen={isIntroOpen}
        onClose={() => setIsIntroOpen(false)}
        title={`${firstName} in 30 seconds`}
        titleId="hero-intro-modal-title"
        description="A quick look at my work, background, and the skills I bring to a project."
        desktopWidthClassName="max-w-4xl"
        closeLabel="Close 30-second intro"
        footer={
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {resumeUrl ? (
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-bg-elevated px-5 py-2.5 text-sm font-medium text-text-primary transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-line-hover hover:text-teal active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card md:text-base"
              >
                <Download
                  className="mr-2 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
                  size={16}
                  aria-hidden="true"
                />
                Grab my CV
              </a>
            ) : null}
            <a
              href="/about"
              className="group inline-flex min-h-[44px] items-center justify-center rounded-lg border border-transparent bg-teal px-5 py-2.5 text-sm font-semibold text-on-accent transition-all duration-300 ease-out hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_8px_24px_-8px_var(--teal-glow)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card md:text-base"
            >
              Open full profile
              <ArrowRight
                className="ml-2 shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1"
                size={16}
                aria-hidden="true"
              />
            </a>
          </div>
        }
      >
        <div className="space-y-7">
          <section className="grid gap-5 sm:grid-cols-[132px_minmax(0,1fr)] sm:items-start">
            <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border border-line bg-bg-elevated sm:mx-0 sm:h-32 sm:w-32">
              {about.avatarUrl ? (
                <img
                  src={about.avatarUrl}
                  alt={fullName}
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

            <div className="min-w-0 space-y-3 text-center sm:text-left">
              {about.tagline ? (
                <p className="font-display text-lg font-semibold text-text-primary md:text-xl">
                  {about.tagline}
                </p>
              ) : null}

              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                {realRoles.map((role) => (
                  <span
                    key={role}
                    className="rounded-full border border-line bg-bg-elevated px-3 py-1.5 font-mono text-[11px] text-text-primary md:text-xs"
                  >
                    {role}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-text-secondary sm:justify-start md:text-sm">
                {about.location ? <span>{about.location}</span> : null}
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

              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-tertiary">
                  In one breath
                </p>
                <p className="mt-1 text-sm leading-relaxed text-text-primary md:text-base">
                  {heroBio}
                </p>
              </div>
            </div>
          </section>

          {highlights.length > 0 ? (
            <section aria-labelledby="hero-intro-work-title">
              <h4
                id="hero-intro-work-title"
                className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-tertiary"
              >
                Selected work
              </h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {highlights.map((project) => (
                  <a
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className="group min-w-0 rounded-xl border border-line bg-bg-elevated p-4 transition-colors hover:border-line-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-tertiary">
                      {project.category}
                    </span>
                    <h5 className="mt-1 font-display text-sm font-semibold text-text-primary transition-colors group-hover:text-teal md:text-base">
                      {project.title}
                    </h5>
                    <p className="mt-2 text-xs leading-relaxed text-text-secondary md:text-sm">
                      {project.summary}
                    </p>
                  </a>
                ))}
              </div>
            </section>
          ) : null}

          {workExperience.length > 0 ? (
            <section aria-labelledby="hero-intro-experience-title">
              <h4
                id="hero-intro-experience-title"
                className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-tertiary"
              >
                Experience
              </h4>
              <ul className="space-y-3">
                {workExperience.map((item) => (
                  <li
                    key={`${item.organization}-${item.title}-${item.startDate}`}
                    className="grid gap-1 border-l border-line pl-3 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-4"
                  >
                    <span className="font-mono text-[10px] text-text-tertiary md:text-xs">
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
                className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-tertiary"
              >
                Skills I use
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
