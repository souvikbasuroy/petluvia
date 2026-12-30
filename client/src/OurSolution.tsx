import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  Image as ImageIcon,
  Languages,
  MessageCircle,
  PenLine,
  ShieldCheck,
  SpellCheck,
  Users,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const AI_AGENTS = [
  {
    index: '01',
    icon: ImageIcon,
    title: 'Image Agent',
    body: 'Analyzes uploaded pet photos and suggests details such as animal type, breed, and appearance.',
    accent: 'text-[#009C9C] bg-[#F0FAF9] ring-[#009C9C]/20',
  },
  {
    index: '02',
    icon: PenLine,
    title: 'Writer Agent',
    body: 'Generates attractive and informative pet descriptions.',
    accent: 'text-[#FF1744] bg-[#FF1744]/8 ring-[#FF1744]/18',
  },
  {
    index: '03',
    icon: SpellCheck,
    title: 'Proofreader Agent',
    body: 'Improves grammar, spelling, and readability.',
    accent: 'text-[#FF9800] bg-[#FF9800]/12 ring-[#FF9800]/22',
  },
  {
    index: '04',
    icon: Languages,
    title: 'Translator Agent',
    body: 'Helps users communicate listings in different languages.',
    accent: 'text-[#009C9C] bg-[#F0FAF9] ring-[#009C9C]/20',
  },
];

const COMMUNITY_ROLES = [
  {
    icon: Home,
    title: 'Pet Owners',
    body: 'Share pets that need a new home.',
    accent: 'text-[#009C9C] bg-[#F0FAF9] ring-[#009C9C]/18',
  },
  {
    icon: Heart,
    title: 'Adopters',
    body: 'Discover animals looking for loving families.',
    accent: 'text-[#FF1744] bg-[#FF1744]/8 ring-[#FF1744]/16',
  },
  {
    icon: Users,
    title: 'Rescuers & Volunteers',
    body: 'Help abandoned and vulnerable animals.',
    accent: 'text-[#FF9800] bg-[#FF9800]/12 ring-[#FF9800]/20',
  },
  {
    icon: Building2,
    title: 'Shelters & NGOs',
    body: 'Publish available animals and connect with potential adopters.',
    accent: 'text-[#009C9C] bg-[#F0FAF9] ring-[#009C9C]/18',
  },
];

const MESSAGING_POINTS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: ShieldCheck,
    title: 'Direct Conversations',
    body: 'Discuss adoption and rehoming without sharing personal contact details publicly.',
  },
  {
    icon: Zap,
    title: 'Instant Communication',
    body: 'Ask questions and receive responses through the platform.',
  },
  {
    icon: MessageCircle,
    title: 'Better Coordination',
    body: "Discuss an animal's needs, background, health information, and adoption arrangements.",
  },
];

const OVERVIEW_PILLARS = [
  { num: '01', title: 'AI Smart Listings', note: 'Four Gemini agents assist every post', target: 1, color: 'text-[#009C9C]' },
  { num: '02', title: 'Community for Everyone', note: 'Owners, adopters, rescuers & shelters', target: 2, color: 'text-[#FF1744]' },
  { num: '03', title: 'Real-Time Messaging', note: 'Private, direct adoption conversations', target: 3, color: 'text-[#009C9C]' },
  { num: '04', title: 'Pets Around the World', note: 'Global map uniting lives across borders', target: 4, color: 'text-[#FF9800]' },
];

const CHAPTER_LABELS = [
  'Overview',
  '01. AI Listings',
  '02. Community',
  '03. Messaging',
  '04. World Map',
] as const;

const SLIDE_REST_PROGRESS = [0.04, 0.305, 0.535, 0.765, 0.98] as const;

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function useIsDesktopScrollStage() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mqWidth = window.matchMedia('(min-width: 1024px) and (min-height: 660px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEnabled(mqWidth.matches && !mqMotion.matches);
    sync();
    mqWidth.addEventListener('change', sync);
    mqMotion.addEventListener('change', sync);
    return () => {
      mqWidth.removeEventListener('change', sync);
      mqMotion.removeEventListener('change', sync);
    };
  }, []);

  return enabled;
}

function GlobalPetMapVisual() {
  return (
    <div className="flex h-full min-h-[190px] w-full items-center justify-center bg-gradient-to-br from-[#f0faf9] via-[#ffffff] to-[#fff8ee] p-4 sm:min-h-[220px] sm:p-5">
      <img
        src="/assets/images/Create_world_map_of_pets.webp"
        alt="World map of pets available for adoption"
        className="block h-full w-full rounded-2xl object-contain drop-shadow-[0_12px_24px_rgba(0,80,80,0.12)]"
        loading="lazy"
      />
    </div>
  );
}

export default function OurSolution() {
  const isScrollStage = useIsDesktopScrollStage();
  const sectionRef = useRef<HTMLElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef(0);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);

  const applyScrollVisuals = useCallback((progress: number) => {
    const ts = [
      easeInOutCubic(clamp((progress - 0.13) / 0.12)),
      easeInOutCubic(clamp((progress - 0.36) / 0.12)),
      easeInOutCubic(clamp((progress - 0.59) / 0.12)),
      easeInOutCubic(clamp((progress - 0.82) / 0.12)),
    ];

    for (let i = 0; i < 5; i++) {
      const el = slideRefs.current[i];
      if (!el) continue;

      const enterT = i === 0 ? 1 : ts[i - 1];
      const exitT = i === 4 ? 0 : ts[i];

      const enterTx = -104 * (1 - enterT);
      const exitTx = 26 * exitT;
      const tx = enterTx + exitTx;
      const scale = (i === 0 ? 1 : 0.965 + 0.035 * enterT) - 0.055 * exitT;
      const enterOpacity = i === 0 ? 1 : clamp(enterT * 1.45);
      const exitOpacity = i === 4 ? 1 : 1 - easeOutCubic(exitT);
      const opacity = enterOpacity * exitOpacity;

      el.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scale(${scale.toFixed(4)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.pointerEvents = enterT >= 0.5 && exitT < 0.5 ? 'auto' : 'none';
    }

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${(0.06 + 0.94 * clamp(progress)).toFixed(4)})`;
    }

    let nextActive = 0;
    for (let i = 0; i < 4; i++) {
      if (ts[i] >= 0.45) nextActive = i + 1;
    }
    if (nextActive !== activeRef.current) {
      activeRef.current = nextActive;
      setActiveIndex(nextActive);
    }
  }, []);

  useEffect(() => {
    if (!isScrollStage) return;

    let rafId = 0;
    const measure = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const navOffset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 78;
      const stickyHeight = window.innerHeight - navOffset;
      const scrollable = Math.max(1, el.offsetHeight - stickyHeight);
      const progress = clamp((navOffset - rect.top) / scrollable);
      applyScrollVisuals(progress);
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [applyScrollVisuals, isScrollStage]);

  const jumpToSlide = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(4, target));
      if (!isScrollStage) {
        activeRef.current = clamped;
        setActiveIndex(clamped);
        return;
      }
      const el = sectionRef.current;
      if (!el) return;
      const navOffset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 78;
      const stickyHeight = window.innerHeight - navOffset;
      const scrollable = Math.max(1, el.offsetHeight - stickyHeight);
      const sectionTop = el.getBoundingClientRect().top + window.scrollY;
      const destination = sectionTop - navOffset + scrollable * SLIDE_REST_PROGRESS[clamped];
      window.scrollTo({ top: destination, behavior: 'smooth' });
    },
    [isScrollStage]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isScrollStage) return;
    pointerStartX.current = e.clientX;
    pointerStartY.current = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isScrollStage || pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    const dy = e.clientY - pointerStartY.current;
    pointerStartX.current = null;
    pointerStartY.current = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    if (dx > 0 && activeIndex < 4) jumpToSlide(activeIndex + 1);
    else if (dx < 0 && activeIndex > 0) jumpToSlide(activeIndex - 1);
  };

  const renderSlide = (index: number) => {
    if (index === 0) {
      return (
        <div className="grid h-full grid-cols-1 items-stretch lg:grid-cols-12">
        <div className="flex flex-col justify-center px-5 py-5 sm:px-7 sm:py-6 lg:col-span-7 lg:px-8 lg:py-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#009C9C]">
            <span>Our Solution</span>
            <span aria-hidden="true" className="text-[#171717]/25">/</span>
            <span className="tabular-nums text-[#171717]/50">01 of 05</span>
          </div>

          <h2 className="font-display mt-2.5 text-balance text-xl font-black uppercase leading-[1.06] tracking-[-0.03em] text-black sm:text-2xl lg:text-[31px]">
            One Platform.{' '}
            <span className="text-[#009C9C]">Every Life.</span>{' '}
            <span className="text-[#FF1744]">Every Connection.</span>
          </h2>

          <p className="mt-3 max-w-xl text-[13px] leading-[1.58] text-[#171717]/85 sm:text-[13.5px]">
            PETLUVIA is more than an animal adoption platform. It is a digital community designed to connect pet owners, animal lovers, rescuers, volunteers, and shelters in one place.
          </p>
          <p className="mt-2.5 max-w-xl text-[13px] leading-[1.58] text-[#171717]/80 sm:text-[13.5px]">
            We combine AI-powered assistance with a simple online communication system to make pet adoption and rehoming easier, faster, and more accessible.
          </p>
        </div>

        <div className="flex flex-col justify-center border-t border-[#009C9C]/14 bg-[#F0FAF9]/75 px-5 py-5 sm:px-7 lg:col-span-5 lg:border-t-0 lg:border-l lg:px-6 lg:py-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#171717]/50">
            Four Pillars
          </p>
          <ul className="mt-2 divide-y divide-[#009C9C]/15">
            {OVERVIEW_PILLARS.map((pillar) => (
              <li key={pillar.num}>
                <button
                  type="button"
                  onClick={() => jumpToSlide(pillar.target)}
                  className="group flex w-full cursor-pointer items-center justify-between gap-2.5 py-2.5 text-left transition-colors hover:text-[#008080] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#009C9C]"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span className={`font-display text-sm font-black tabular-nums ${pillar.color}`}>
                      {pillar.num}.
                    </span>
                    <div>
                      <p className="font-display text-[13px] font-extrabold tracking-tight text-black transition-colors group-hover:text-[#008080] sm:text-[13.5px]">
                        {pillar.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#171717]/68">
                        {pillar.note}
                      </p>
                    </div>
                  </div>
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#009C9C]/70 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
        </div>
      );
    }

    if (index === 1) {
      return (
        <div className="grid h-full grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center px-5 py-5 sm:px-7 lg:col-span-5 lg:px-7 lg:py-5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#009C9C]">
              <span>Pillar 01</span>
              <span aria-hidden="true" className="text-[#171717]/25">/</span>
              <span className="tabular-nums text-[#171717]/50">02 of 05</span>
            </div>

            <h3 className="font-display mt-2 flex flex-wrap items-baseline gap-x-2 text-lg font-black uppercase leading-[1.06] tracking-[-0.025em] text-black sm:text-xl lg:text-[25px]">
              <span className="tabular-nums text-[#009C9C]">01.</span>
              <span>AI-Powered Smart Pet Listings</span>
            </h3>

            <p className="mt-2.5 text-[12.5px] leading-[1.55] text-[#171717]/80 sm:text-[13px]">
              Creating a pet listing shouldn&apos;t be complicated. PETLUVIA uses four independent AI agents powered by Gemini through its backend to help users create better listings.
            </p>
            <p className="font-display mt-3 text-[13.5px] font-extrabold leading-snug text-[#009C9C] sm:text-[14.5px]">
              Less typing. Better listings. More chances of finding a loving home.
            </p>
            <p className="mt-2 text-[11.5px] leading-[1.5] text-[#171717]/68 sm:text-[12px]">
              Every AI-generated suggestion can be reviewed, edited, and approved by the user before publishing.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-x-5 gap-y-3 border-t border-[#009C9C]/14 bg-[#F0FAF9]/55 px-5 py-5 sm:grid-cols-2 sm:px-7 lg:col-span-7 lg:content-center lg:border-t-0 lg:border-l lg:px-6 lg:py-5">
            {AI_AGENTS.map(({ index: agentIdx, icon: Icon, title, body, accent }) => (
              <div key={title} className="flex flex-col border-b border-black/10 pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`grid h-8 w-8 place-items-center rounded-lg ring-1 ${accent}`}>
                    <Icon className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  <span className="font-display text-[11px] font-black tabular-nums text-black/30">
                    {agentIdx}
                  </span>
                </div>
                <h4 className="font-display mt-2 text-[13px] font-extrabold tracking-tight text-black">
                  {title}
                </h4>
                <p className="mt-0.5 text-[11.5px] leading-[1.45] text-[#171717]/78">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (index === 2) {
      return (
        <div className="flex h-full flex-col justify-center px-5 py-5 sm:px-7 lg:px-8 lg:py-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#FF1744]">
            <span>Pillar 02</span>
            <span aria-hidden="true" className="text-[#171717]/25">/</span>
            <span className="tabular-nums text-[#171717]/50">03 of 05</span>
          </div>

          <div className="mt-2 flex flex-col justify-between gap-2 lg:flex-row lg:items-end">
            <div>
              <h3 className="font-display flex flex-wrap items-baseline gap-x-2 text-xl font-black uppercase leading-[1.05] tracking-[-0.025em] text-black sm:text-2xl lg:text-[28px]">
                <span className="tabular-nums text-[#FF1744]">02.</span>
                <span>A Community for Everyone</span>
              </h3>
              <p className="mt-1.5 max-w-2xl text-[12.5px] leading-[1.55] text-[#171717]/80 sm:text-[13px]">
                PETLUVIA allows multiple users to create individual accounts and become part of a growing animal-loving community.
              </p>
            </div>
            <p className="text-xs font-semibold text-[#009C9C] lg:text-right">
              Everyone gets a place to share, discover, and contribute.
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COMMUNITY_ROLES.map(({ icon: Icon, title, body, accent }) => (
              <div
                key={title}
                className="flex flex-col rounded-xl border border-[#009C9C]/14 bg-[#F0FAF9]/65 p-3.5 transition-colors hover:bg-[#F0FAF9]"
              >
                <span className={`grid h-8 w-8 place-items-center rounded-lg ring-1 ${accent}`}>
                  <Icon className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                </span>
                <h4 className="font-display mt-2.5 text-[13.5px] font-extrabold tracking-tight text-black">
                  {title}
                </h4>
                <p className="mt-1 text-[12px] leading-[1.48] text-[#171717]/78">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (index === 3) {
      return (
        <div className="grid h-full grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center px-5 py-5 sm:px-7 lg:col-span-5 lg:px-7 lg:py-6">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#009C9C]">
              <span>Pillar 03</span>
              <span aria-hidden="true" className="text-[#171717]/25">/</span>
              <span className="tabular-nums text-[#171717]/50">04 of 05</span>
            </div>

            <h3 className="font-display mt-2 flex flex-wrap items-baseline gap-x-2 text-lg font-black uppercase leading-[1.06] tracking-[-0.025em] text-black sm:text-xl lg:text-[26px]">
              <span className="tabular-nums text-[#009C9C]">03.</span>
              <span>Real-Time Online Messaging</span>
            </h3>

            <p className="mt-2.5 text-[12.5px] leading-[1.55] text-[#171717]/85 sm:text-[13px]">
              Finding a potential adopter is only the beginning. Communication makes the connection meaningful.
            </p>
            <p className="mt-2 text-[12.5px] leading-[1.55] text-[#171717]/80 sm:text-[13px]">
              PETLUVIA provides a built-in inbox and messaging system that allows users to communicate directly with pet owners, rescuers, and shelters.
            </p>
            <p className="font-display mt-3 text-[13.5px] font-extrabold leading-snug text-[#FF1744] sm:text-[14.5px]">
              No scattered WhatsApp messages. No missed connections. Just meaningful conversations.
            </p>
          </div>

          <div className="flex flex-col justify-center border-t border-[#009C9C]/14 bg-[#F0FAF9]/55 px-5 py-5 sm:px-7 lg:col-span-7 lg:border-t-0 lg:border-l lg:px-7 lg:py-6">
            <ul className="divide-y divide-[#009C9C]/16 border-t border-b border-[#009C9C]/16">
              {MESSAGING_POINTS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-[#009C9C] ring-1 ring-[#009C9C]/20">
                    <Icon className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  <div>
                    <h4 className="font-display text-[13px] font-extrabold tracking-tight text-black sm:text-[13.5px]">
                      {title}
                    </h4>
                    <p className="mt-0.5 text-[12px] leading-[1.48] text-[#171717]/78">
                      {body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      );
    }

    return (
      <div className="grid h-full grid-cols-1 items-stretch lg:grid-cols-12">
        <div className="flex flex-col justify-center px-5 py-5 sm:px-7 lg:col-span-6 lg:px-8 lg:py-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#FF9800]">
            <span>04. Pets Around the World</span>
            <span aria-hidden="true" className="text-[#171717]/25">/</span>
            <span className="tabular-nums text-[#171717]/50">05 of 05</span>
          </div>

          <h3 className="font-display mt-2.5 text-balance text-xl font-black uppercase leading-[1.06] tracking-[-0.03em] text-black sm:text-2xl lg:text-[31px]">
            Every Little Life{' '}
            <span className="text-[#009C9C]">Deserves</span>{' '}
            <span className="text-[#FF1744]">a Home.</span>
          </h3>

          <p className="mt-3 text-[12.5px] leading-[1.58] text-[#171717]/85 sm:text-[13px]">
            Explore PETLUVIA&apos;s global pet map and discover animals waiting for love. From playful puppies in India to adorable rabbits in Europe and beautiful birds across the world, every pin represents a life looking for a better tomorrow.
          </p>

          <p className="mt-2 text-[12.5px] leading-[1.58] text-[#171717]/80 sm:text-[13px]">
            Find nearby pets, explore distant locations, and connect with people who care.
          </p>

          <p className="font-display mt-3 text-[13.5px] font-extrabold leading-snug tracking-tight text-black sm:text-[15px]">
            One World. <span className="text-[#009C9C]">Countless Little Lives.</span>{' '}
            <span className="text-[#FF1744]">One Place to Find Them.</span>
          </p>
        </div>

        <div className="border-t border-[#009C9C]/14 lg:col-span-6 lg:border-t-0 lg:border-l">
          <GlobalPetMapVisual />
        </div>
      </div>
    );
  };

  const themeAttr = activeIndex === 4 ? 'amber' : activeIndex === 2 ? 'coral' : activeIndex === 1 || activeIndex === 3 ? 'aqua' : 'teal';

  return (
    <div id="our-solution" className="solution-section">
      <section
        ref={sectionRef}
        data-sol-theme={themeAttr}
        className={isScrollStage ? 'why-glow-section sol-glow-section sol-scroll-runway' : 'why-glow-section sol-glow-section why-compact-section'}
      >
        <div className={isScrollStage ? 'why-sticky-stage' : 'why-compact-stage'}>
          <div className="why-ambient-field" aria-hidden="true">
            <div className="why-orb sol-orb-a" />
            <div className="why-orb sol-orb-b" />
            <div className="why-orb why-orb-c" />
          </div>

          <div className="relative z-10 mx-auto flex h-full w-full max-w-[1160px] flex-col justify-center px-4 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-3">
            {/* Header & chapter selector */}
            <div className="mb-3 flex flex-col gap-2 sm:mb-4 lg:mb-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#009C9C]">
                  Our Solution
                </p>
                <p className="mt-1 text-xs font-medium text-[#171717]/65 sm:text-[13px]">
                  {isScrollStage
                    ? 'Scroll to slide each pillar in from the left'
                    : 'Swipe or use the arrows to explore each pillar'}
                </p>
              </div>

              <div className="no-scrollbar flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-[#009C9C]/18 bg-white/90 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_18px_-8px_rgba(0,128,128,0.16)] backdrop-blur-md">
                {CHAPTER_LABELS.map((label, idx) => {
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => jumpToSlide(idx)}
                      aria-current={isActive ? 'step' : undefined}
                      className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#009C9C] sm:px-3.5 sm:text-[12.5px] ${
                        isActive
                          ? idx === 4
                            ? 'bg-[#FF9800] text-white shadow-[0_6px_18px_-4px_rgba(255,152,0,0.52)]'
                            : idx === 2
                              ? 'bg-[#FF1744] text-white shadow-[0_6px_18px_-4px_rgba(255,23,68,0.5)]'
                              : 'bg-[#009C9C] text-white shadow-[0_6px_18px_-4px_rgba(0,156,156,0.5)]'
                          : 'text-[#243b38] hover:bg-[#F0FAF9] hover:text-[#008080]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single Luminous Showcase Card */}
            <div className="why-card-halo" data-theme={themeAttr}>
              <div
                className="why-single-card"
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
              >
                <div className="why-card-sheen" aria-hidden="true" />

                {isScrollStage ? (
                  <div className="why-slide-viewport">
                    {[0, 1, 2, 3, 4].map((idx) => (
                      <div
                        key={idx}
                        ref={(el) => {
                          slideRefs.current[idx] = el;
                        }}
                        className={`why-slide-layer sol-slide-layer ${idx === 0 ? 'is-initial' : ''}`}
                        aria-hidden={activeIndex !== idx}
                      >
                        {renderSlide(idx)}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-hidden">
                    <div
                      className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
                    >
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <div key={idx} className="w-full shrink-0" aria-hidden={activeIndex !== idx}>
                          {renderSlide(idx)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom progress rail & prev/next controls */}
            <div className="mt-3 flex items-center justify-between gap-4 lg:mt-3.5">
              <div className="flex flex-1 items-center gap-4">
                <span className="font-display text-xs font-black tabular-nums text-black">
                  0{activeIndex + 1}
                  <span className="mx-1 text-[#171717]/25">/</span>
                  <span className="text-[#171717]/45">05</span>
                </span>

                <div className="why-progress-track">
                  {isScrollStage ? (
                    <div ref={progressBarRef} className="why-progress-fill" data-theme={themeAttr} />
                  ) : (
                    <div
                      className="why-progress-fill"
                      data-theme={themeAttr}
                      style={{
                        transform: `scaleX(${((activeIndex + 1) / 5).toFixed(4)})`,
                        transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    />
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => jumpToSlide(activeIndex - 1)}
                  disabled={activeIndex === 0}
                  aria-label="Previous solution card"
                  className="why-arrow-btn"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSlide(activeIndex + 1)}
                  disabled={activeIndex === 4}
                  aria-label="Next solution card"
                  className="why-arrow-btn"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
