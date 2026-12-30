import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  PawPrint,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface ShowcasePage {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  summary: string;
  src: string;
  alt: string;
  accent: string;
  softBg: string;
  icon: LucideIcon;
}

const SHOWCASE_PAGES: ShowcasePage[] = [
  {
    id: 'pet-listings',
    index: '01',
    title: 'Find & Add a Pet',
    subtitle: 'All pet profiles in one clean gallery',
    summary:
      'Browse listings with complete breed, age, size, location, and temperament details, filter by animal type or gender, and add a new companion in moments.',
    src: '/assets/images/Petluvia_%20Find%20Your%20Forever%20Friend.webp',
    alt: 'PETLUVIA Find a Pet page displaying Jamuna the parakeet, Alex the puppy, and Cleo the cat with breed, age, location, and Add a Pet controls',
    accent: '#009C9C',
    softBg: 'rgba(0, 156, 156, 0.09)',
    icon: PawPrint,
  },
  {
    id: 'chat-dashboard',
    index: '02',
    title: 'Adoption Chat Dashboard',
    subtitle: 'Private conversations with owners',
    summary:
      'Message pet owners, rescuers, and shelters directly inside a thread tied to each listing—keeping phone numbers and personal contact info private.',
    src: '/assets/images/Pet%20Adoption%20Chat%20Dashboard.webp',
    alt: 'PETLUVIA private Adoption Chat Dashboard showing a conversation about Jamuna between adopter and owner with read receipts',
    accent: '#FF1744',
    softBg: 'rgba(255, 23, 68, 0.08)',
    icon: MessageCircle,
  },
  {
    id: 'world-map',
    index: '03',
    title: 'Pets Around the World',
    subtitle: 'Discover nearby and global listings',
    summary:
      'Explore approximate city-level pins across your neighborhood and around the world, search by breed or city, and open any pet profile directly from the map.',
    src: '/assets/images/Pet%20Map_%20Find%20Friends%20Nearby.webp',
    alt: 'PETLUVIA Pet Map page showing global city-level pet pins across Europe, Africa, and India alongside a searchable Explore pets list',
    accent: '#FF9800',
    softBg: 'rgba(255, 152, 0, 0.1)',
    icon: MapPin,
  },
];

const AUTO_INTERVAL_MS = 5800;

export default function AppShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (isPaused || reducedMotion) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_PAGES.length);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isPaused, reducedMotion]);

  const selectPage = useCallback((idx: number) => {
    setActiveIndex(idx);
    setIsPaused(true);
  }, []);

  const stepPage = useCallback((delta: number) => {
    setActiveIndex((prev) => (prev + delta + SHOWCASE_PAGES.length) % SHOWCASE_PAGES.length);
    setIsPaused(true);
  }, []);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    stepPage(dx < 0 ? 1 : -1);
  };

  const current = SHOWCASE_PAGES[activeIndex];
  const themeAttr = activeIndex === 2 ? 'amber' : activeIndex === 1 ? 'coral' : 'teal';

  return (
    <section
      id="platform-preview"
      className="gallery-section relative w-full overflow-x-clip py-14 sm:py-20 lg:py-28"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="gallery-ambient" aria-hidden="true">
        <div className="gallery-orb gallery-orb-a" data-theme={themeAttr} />
        <div className="gallery-orb gallery-orb-b" data-theme={themeAttr} />
      </div>

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8 md:px-10 lg:px-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1744]">
            Inside PETLUVIA
          </p>
          <h2 className="font-display mt-3 text-balance text-[clamp(1.9rem,5.2vw,3.25rem)] font-black uppercase leading-[1.03] tracking-[-0.03em] text-black">
            See Every Page in{' '}
            <span className="text-[#009C9C]">Action.</span>
          </h2>
          <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-[1.68] text-[#171717]/80 sm:mt-4 sm:text-base lg:text-[17px]">
            Take a closer look at the three core pages connecting pet owners, adopters, rescuers, and shelters across the world.
          </p>
        </div>

        <div className="mt-9 grid items-stretch gap-6 sm:mt-12 sm:gap-8 lg:mt-14 lg:grid-cols-12 lg:gap-10">
          <div className="order-2 flex flex-col justify-between gap-6 lg:order-1 lg:col-span-4">
            <div className="flex flex-col divide-y divide-[#009C9C]/14 border-t border-b border-[#009C9C]/14">
              {SHOWCASE_PAGES.map((page, idx) => {
                const active = idx === activeIndex;
                const Icon = page.icon;
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => selectPage(idx)}
                    aria-current={active ? 'true' : undefined}
                    className={`group relative cursor-pointer px-4 py-5 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#009C9C] sm:px-5 ${
                      active
                        ? 'bg-white shadow-[0_14px_34px_-20px_rgba(0,128,128,0.28)]'
                        : 'hover:bg-white/65'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                        style={{
                          background: active ? page.accent : page.softBg,
                          color: active ? '#ffffff' : page.accent,
                        }}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span
                            className="font-display text-sm font-black tabular-nums"
                            style={{ color: page.accent }}
                          >
                            {page.index}.
                          </span>
                          <h3 className="font-display text-base font-black tracking-tight text-black sm:text-[17px]">
                            {page.title}
                          </h3>
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-[#171717]/60">
                          {page.subtitle}
                        </p>
                        {active && (
                          <p className="mt-2.5 text-[13.5px] leading-[1.62] text-[#171717]/80">
                            {page.summary}
                          </p>
                        )}
                      </div>
                    </div>

                    {active && !isPaused && !reducedMotion && (
                      <span
                        key={`${page.id}-progress`}
                        className="gallery-row-progress"
                        style={{ background: page.accent }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepPage(-1)}
                aria-label="Previous screenshot"
                className="why-arrow-btn h-11 w-11"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepPage(1)}
                aria-label="Next screenshot"
                className="why-arrow-btn h-11 w-11"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <span className="ml-2 font-display text-xs font-black tabular-nums text-black">
                {current.index}
                <span className="mx-1 text-[#171717]/25">/</span>
                <span className="text-[#171717]/45">03</span>
              </span>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-8">
            <div
              className="gallery-stage-halo w-full touch-pan-y"
              data-theme={themeAttr}
              onPointerDown={handleStagePointerDown}
              onPointerUp={handleStagePointerUp}
            >
              <div className="gallery-stage-inner">
                {SHOWCASE_PAGES.map((page, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <img
                      key={page.id}
                      src={page.src}
                      alt={page.alt}
                      draggable={false}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      aria-hidden={!active}
                      className={`gallery-stage-img ${active ? 'is-active' : ''}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
