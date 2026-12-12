import {
  GLYPH_CONTRACT,
  GLYPH_FREELANCE,
  GLYPH_FULLTIME,
  GLYPH_MENTORING,
  GLYPH_REMOTE,
  GLYPH_SPEAKING,
  MOTIF_AI,
  MOTIF_AUTOMATION,
  MOTIF_IOT,
  MOTIF_MENTORING,
  MOTIF_NETWORK,
  MOTIF_SPEAKING,
  MOTIF_WEB,
  STAGE_BRIEF,
  STAGE_BUILD,
  STAGE_DEAL,
  STAGE_REVIEW,
  STAGE_REVISE,
  STAGE_SHIP,
} from './motifs';

export interface TechnicalService {
  readonly index: string;
  readonly motif: string;
  readonly title: string;
  readonly outcome: string;
  readonly description: string;
  readonly stack: readonly string[];
}

export interface BeyondCodeOffer {
  readonly motif: string;
  readonly title: string;
  readonly outcome: string;
  readonly description: string;
}

export interface ProcessStep {
  readonly step: string;
  readonly phase: string;
  readonly motif: string;
  readonly title: string;
  readonly timing: string;
  readonly description: string;
  readonly youBring: string;
  readonly youGet: string;
}

export interface EngagementType {
  readonly label: string;
  readonly fit: string;
  readonly glyph: string;
  readonly detail: string;
  readonly signals: readonly string[];
}

export interface WorkingDetail {
  readonly label: string;
  readonly value: string;
}

export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface AvailabilityCopy {
  readonly label: string;
  readonly dotClass: string;
  readonly pulse: boolean;
}

export const AVAILABILITY_COPY: Record<string, AvailabilityCopy> = {
  available: { label: 'Open to new work', dotClass: 'bg-green', pulse: true },
  busy: { label: 'Limited availability', dotClass: 'bg-amber', pulse: false },
  unavailable: { label: 'Not taking new engagements', dotClass: 'bg-text-tertiary', pulse: false },
};

export const technicalServices: readonly TechnicalService[] = [
  {
    index: '01',
    motif: MOTIF_WEB,
    title: 'Full-Stack Web & Product Development',
    outcome: 'I build web apps for tasks like event registration and asset management.',
    description:
      'I handle the interface, backend, and deployment. I typically use Next.js with Laravel or Node.js, and PostgreSQL or MySQL for storage.',
    stack: ['Next.js', 'Laravel', 'PostgreSQL'],
  },
  {
    index: '02',
    motif: MOTIF_NETWORK,
    title: 'System Integration',
    outcome: 'Your existing tools can share data through an API.',
    description:
      'I set up authenticated APIs, track how data moves between services, and document the connections for your team.',
    stack: ['REST', 'AWS', 'Postgres'],
  },
  {
    index: '03',
    motif: MOTIF_IOT,
    title: 'IoT & Hardware Builds',
    outcome: 'I build sensor systems for monitoring water quality and power use.',
    description:
      'I wire and calibrate sensors, program the devices to reconnect after outages, and send readings to a dashboard over MQTT.',
    stack: ['ESP32', 'MQTT', 'Telemetry'],
  },
  {
    index: '04',
    motif: MOTIF_AUTOMATION,
    title: 'Automation Workflows',
    outcome: 'Your team can automate tasks they repeat by hand.',
    description:
      'I build workflows in n8n and Python that retry failed steps and alert you when a task needs attention.',
    stack: ['n8n', 'Python', 'Alerting'],
  },
  {
    index: '05',
    motif: MOTIF_AI,
    title: 'AI Integration',
    outcome: 'An AI assistant can search your documents and cite its sources.',
    description:
      'The assistant can look up relevant passages and use them to draft a response you can check against the original documents.',
    stack: ['RAG', 'LangChain', 'pgvector'],
  },
];

export const beyondTheCode: readonly BeyondCodeOffer[] = [
  {
    motif: MOTIF_SPEAKING,
    title: 'Speaking',
    outcome: 'I give talks on automation, IoT, and AI for students and community groups.',
    description:
      'I walk through systems I’ve built, including what went wrong and how I dealt with it.',
  },
  {
    motif: MOTIF_MENTORING,
    title: 'Mentoring',
    outcome: 'I help students plan and finish their first project.',
    description:
      'In individual or small group sessions, we review your code, discuss how the parts fit together, and decide what to learn next.',
  },
];

export const processSteps: readonly ProcessStep[] = [
  {
    step: '01',
    phase: 'Brief',
    motif: STAGE_BRIEF,
    title: 'Tell me what you need',
    timing: 'Day one',
    description:
      'Describe who will use the system and what they need to do. If something already exists, show me where it falls short.',
    youBring: 'A rough description and any work you’ve already done.',
    youGet: 'Follow-up questions to narrow down the scope.',
  },
  {
    step: '02',
    phase: 'Deal',
    motif: STAGE_DEAL,
    title: 'Agree on scope and price',
    timing: 'A day or two',
    description:
      'I’ll tell you if the work is a good fit. If it is, I’ll put the scope, price, and timeline in writing before I start.',
    youBring: 'Your deadline and a budget range, if you have one.',
    youGet: 'A written scope with milestones and a fixed price.',
  },
  {
    step: '03',
    phase: 'Build',
    motif: STAGE_BUILD,
    title: 'Try each part as I build it',
    timing: 'Milestone by milestone',
    description:
      'At each milestone, I share a working version so you can try it and see what’s changed.',
    youBring: 'Access to the systems we need to connect.',
    youGet: 'Working software at each milestone.',
  },
  {
    step: '04',
    phase: 'Review',
    motif: STAGE_REVIEW,
    title: 'Review it with your own data',
    timing: 'Each milestone',
    description:
      'Run through the tasks your users will do. We’ll make a list of anything that needs to change.',
    youBring: 'An honest run-through and the edge cases you know about.',
    youGet: 'A demo, a changelog, and a list of what is still open.',
  },
  {
    step: '05',
    phase: 'Revise',
    motif: STAGE_REVISE,
    title: 'We fix what the review found',
    timing: 'Before sign-off',
    description:
      'The price covers revisions within the agreed scope. I’ll quote separately for any new work.',
    youBring: 'A list of the changes that matter most to you.',
    youGet: 'The agreed fixes and a quote for any additional work.',
  },
  {
    step: '06',
    phase: 'Ship',
    motif: STAGE_SHIP,
    title: 'Launch and hand over the project',
    timing: 'Handover',
    description:
      'I deploy the system and document how to run it so your team can take over.',
    youBring: 'Hosting details and a list of people who need access.',
    youGet: 'Source code, deployment settings, documentation, and a short support period.',
  },
];

export const engagementTypes: readonly EngagementType[] = [
  {
    label: 'Freelance',
    fit: 'Project-based',
    glyph: GLYPH_FREELANCE,
    detail: 'We agree on one deliverable and a fixed price before I start.',
    signals: ['Fixed price', 'One deliverable'],
  },
  {
    label: 'Contract',
    fit: '3-6 months',
    glyph: GLYPH_CONTRACT,
    detail: 'I work with your team for three to six months, with a review at each milestone.',
    signals: ['Milestone billing', 'Reviewable'],
  },
  {
    label: 'Full-time',
    fit: 'Hiring',
    glyph: GLYPH_FULLTIME,
    detail: 'I’m interested in roles that combine systems engineering, automation, and AI.',
    signals: ['Long horizon', 'Systems role'],
  },
  {
    label: 'Remote',
    fit: 'GMT+7',
    glyph: GLYPH_REMOTE,
    detail: 'Based in Depok, Indonesia. Comfortable with async work and written handoffs.',
    signals: ['Async first', 'Written handoff'],
  },
  {
    label: 'Speaking engagement',
    fit: 'Events',
    glyph: GLYPH_SPEAKING,
    detail: 'Campus and community sessions on automation, IoT, and AI systems.',
    signals: ['Campus', 'Community'],
  },
  {
    label: 'Mentoring',
    fit: 'Students',
    glyph: GLYPH_MENTORING,
    detail: 'I work with students individually or in small groups on their first project.',
    signals: ['1-on-1', 'Small group'],
  },
];

export const workingDetails: readonly WorkingDetail[] = [
  { label: 'Based in', value: 'Depok, Indonesia' },
  { label: 'Timezone', value: 'GMT+7, async friendly' },
  { label: 'Reply time', value: 'Within a day, usually' },
  { label: 'Languages', value: 'English, Bahasa Indonesia' },
];

export const servedAreas: readonly string[] = ['Indonesia', 'Jakarta', 'Depok', 'Jabodetabek'];

export const faqs: readonly FaqItem[] = [
  {
    id: 'engagement-models',
    question: 'How do you usually work with clients?',
    answer:
      'I usually work remotely. For a single deliverable, we agree on a fixed price. For contracts lasting three to six months, I bill by milestone. I’m also open to full-time systems roles, speaking, and mentoring.',
  },
  {
    id: 'what-i-build',
    question: 'What kind of work do you take on?',
    answer:
      'I build web apps, connect existing systems, and automate repetitive tasks. I also build IoT devices with ESP32 and MQTT, and AI assistants that search your documents and cite sources.',
  },
  {
    id: 'pricing',
    question: 'Do I know the price before work starts?',
    answer:
      'Yes. I give you a written quote and timeline once we agree on the scope. The price includes revisions within that scope. I quote separately for new work.',
  },
  {
    id: 'progress',
    question: 'How do I see progress while you build?',
    answer:
      'At each milestone, you can try a working version with your own data. I also share a demo, a summary of changes, and a list of open issues.',
  },
  {
    id: 'handover',
    question: 'What do I get when the project ends?',
    answer:
      'I deploy the system and give your team the source code, deployment settings, and documentation. I also provide support for a short period after handover.',
  },
  {
    id: 'location-timezone',
    question: 'Where are you based? Can we work remotely?',
    answer:
      'I’m based in Depok, Indonesia (GMT+7). I usually work remotely and use written handoffs when our hours don’t overlap. We can also meet in person in Greater Jakarta.',
  },
  {
    id: 'reply-time',
    question: 'How quickly do you reply, and in which language?',
    answer:
      'Usually within a day. Write in English or Bahasa Indonesia, whichever is more natural for you, and I reply in the same language.',
  },
  {
    id: 'message-or-call',
    question: 'Should I send a message or book a call?',
    answer:
      'Send a message if you have a quick question or you’re still figuring out what you need. Book a call if you want to talk through a plan or show me how your system works.',
  },
];
