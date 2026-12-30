import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  EyeOff,
  HeartHandshake,
  Layers,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface StoryPoint {
  icon: LucideIcon;
  title: string;
  body: string;
}

const VISIBILITY_POINTS: StoryPoint[] = [
  {
    icon: Share2,
    title: 'Limited Reach',
    body: 'People usually share adoption or rehoming posts through WhatsApp Status, Facebook groups, or personal contacts, where visibility is limited and temporary.',
  },
  {
    icon: EyeOff,
    title: 'Missed Connections',
    body: 'Potential adopters may never see these posts, even when they are willing to provide a loving home.',
  },
  {
    icon: Layers,
    title: 'No Central Platform',
    body: 'Information about abandoned, rescued, lost, or available pets remains scattered across different social media platforms and communities.',
  },
];

const TRUST_POINTS: StoryPoint[] = [
  {
    icon: ShieldAlert,
    title: 'Uncertain Background',
    body: 'There is often no proper way to verify information about the animal or the person offering it.',
  },
  {
    icon: HeartHandshake,
    title: 'Irresponsible Rehoming',
    body: 'Without proper awareness and guidance, animals may end up with unsuitable owners or face further neglect.',
  },
  {
    icon: Compass,
    title: 'Lack of Awareness',
    body: "Many people want to help animals but don't know where to find adoption opportunities, rescue support, or nearby shelters.",
  },
];

const CHAPTER_LABELS = ['Overview', '01. Visibility', '02. Trust & Access'] as const;

const SLIDE_REST_PROGRESS = [0.06, 0.5, 0.94] as const;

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

function renderSlideContent(index: number) {
  if (index === 0) {
    return (
      <div className="grid h-full grid-cols-1 items-stretch lg:grid-cols-12">
        <div className="flex flex-col justify-center px-5 py-5 sm:px-7 sm:py-6 lg:col-span-7 lg:px-8 lg:py-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#FF1744]">
            <span>Why It Matters</span>
            <span aria-hidden="true" className="text-[#171717]/25">/</span>
            <span className="tabular-nums text-[#171717]/50">01 of 03</span>
          </div>

          <h2 className="font-display mt-2.5 text-balance text-xl font-black uppercase leading-[1.06] tracking-[-0.03em] text-black sm:text-2xl lg:text-[31px]">
            The Growing Problem of{' '}
            <span className="text-[#009C9C]">Pet Abandonment</span>{' '}
            <span className="text-[#FF1744]">&amp; Rehoming</span>
          </h2>

          <p className="mt-3 max-w-xl text-[13px] leading-[1.6] text-[#171717]/85 sm:text-[13.5px]">
            In India, countless animals are abandoned, left without proper care, or separated from their owners every day. Sometimes, families can no longer afford to care for their pets, relocate, or face personal circumstances that force them to find a new home for their companions.
          </p>

          <p className="mt-3 text-sm font-semibold text-black sm:text-[15px]">
            But finding a responsible new home isn&apos;t easy.
          </p>
        </div>

        <div className="relative h-[190px] overflow-hidden bg-[#F0FAF9] sm:h-[240px] lg:col-span-5 lg:h-auto lg:min-h-0">
          <img
            src="/assets/images/help1_c53aef7a.jpeg"
            alt="Compassionate rescuer feeding street dogs from bowls outdoors in India"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="why-slide-media h-full w-full object-cover object-center"
          />
          <div className="why-media-scrim-teal pointer-events-none absolute inset-0" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="grid h-full grid-cols-1 items-stretch lg:grid-cols-12">
        <div className="flex flex-col justify-center px-5 py-5 sm:px-7 sm:py-6 lg:col-span-7 lg:px-8 lg:py-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#009C9C]">
            <span>Problem 01</span>
            <span aria-hidden="true" className="text-[#171717]/25">/</span>
            <span className="tabular-nums text-[#171717]/50">02 of 03</span>
          </div>

          <h3 className="font-display mt-2 flex flex-wrap items-baseline gap-x-2 text-xl font-black uppercase leading-[1.05] tracking-[-0.025em] text-black sm:text-2xl lg:text-[27px]">
            <span className="tabular-nums text-[#009C9C]">01.</span>
            <span>The Visibility Problem</span>
          </h3>

          <p className="mt-2 max-w-xl text-[12.5px] leading-[1.55] text-[#171717]/80 sm:text-[13px]">
            People who want to rescue, adopt, or rehome animals often have no dedicated platform to reach the right audience.
          </p>

          <ul className="mt-3 divide-y divide-[#009C9C]/15 border-t border-[#009C9C]/15">
            {VISIBILITY_POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex items-start gap-3 py-2.5">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#F0FAF9] text-[#009C9C] ring-1 ring-[#009C9C]/20">
                  <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </span>
                <div>
                  <h4 className="font-display text-[13px] font-extrabold tracking-tight text-black sm:text-[13.5px]">
                    {title}
                  </h4>
                  <p className="mt-0.5 text-[12px] leading-[1.48] text-[#171717]/78 sm:text-[12.5px]">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative h-[190px] overflow-hidden bg-[#F0FAF9] sm:h-[240px] lg:col-span-5 lg:h-auto lg:min-h-0">
          <img
            src="/assets/images/help3_cd6087b1.jpeg"
            alt="Gentle hands feeding a tiny rescued green baby parakeet"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="why-slide-media h-full w-full object-cover object-center"
          />
          <div className="why-media-scrim-aqua pointer-events-none absolute inset-0" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-1 items-stretch lg:grid-cols-12">
      <div className="flex flex-col justify-center px-5 py-5 sm:px-7 sm:py-6 lg:col-span-7 lg:px-8 lg:py-6">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[#FF1744]">
          <span>Problem 02</span>
          <span aria-hidden="true" className="text-[#171717]/25">/</span>
          <span className="tabular-nums text-[#171717]/50">03 of 03</span>
        </div>

        <h3 className="font-display mt-2 flex flex-wrap items-baseline gap-x-2 text-xl font-black uppercase leading-[1.05] tracking-[-0.025em] text-black sm:text-2xl lg:text-[27px]">
          <span className="tabular-nums text-[#FF1744]">02.</span>
          <span>The Trust &amp; Accessibility Problem</span>
        </h3>

        <p className="mt-2 max-w-xl text-[12.5px] leading-[1.55] text-[#171717]/80 sm:text-[13px]">
          Finding an animal a new home is not just about sharing a photograph. It is about finding someone who can provide long-term care and protection.
        </p>

        <ul className="mt-3 divide-y divide-black/10 border-t border-black/10">
          {TRUST_POINTS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex items-start gap-3 py-2.5">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#FF1744]/8 text-[#FF1744] ring-1 ring-[#FF1744]/18">
                <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h4 className="font-display text-[13px] font-extrabold tracking-tight text-black sm:text-[13.5px]">
                  {title}
                </h4>
                <p className="mt-0.5 text-[12px] leading-[1.48] text-[#171717]/78 sm:text-[12.5px]">
                  {body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative h-[200px] overflow-hidden bg-[#F0FAF9] sm:h-[250px] lg:col-span-5 lg:h-auto lg:min-h-0">
        <img
          src="/assets/images/help2_b97c53de.jpeg"
          alt="Smiling animal rescuer gently holding two rescued cats outdoors"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="why-slide-media h-full w-full object-cover object-[50%_18%]"
        />
        <div className="why-media-scrim-coral pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function WhyItMatters() {
  const isScrollStage = useIsDesktopScrollStage();
  const sectionRef = useRef<HTMLElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef(0);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);

  const applyScrollVisuals = useCallback((progress: number) => {
    const t1 = easeInOutCubic(clamp((progress - 0.19) / 0.25));
    const t2 = easeInOutCubic(clamp((progress - 0.59) / 0.25));

    const s0 = slideRefs.current[0];
    const s1 = slideRefs.current[1];
    const s2 = slideRefs.current[2];

    if (s0) {
      const tx = -26 * t1;
      const scale = 1 - 0.055 * t1;
      const opacity = 1 - easeOutCubic(t1);
      s0.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scale(${scale.toFixed(4)})`;
      s0.style.opacity = opacity.toFixed(3);
      s0.style.pointerEvents = t1 < 0.5 ? 'auto' : 'none';
      const img = s0.querySelector<HTMLElement>('.why-slide-media');
      if (img) img.style.transform = `translate3d(${(-8 * t1).toFixed(2)}%, 0, 0) scale(${(1.02 + 0.04 * t1).toFixed(4)})`;
    }

    if (s1) {
      const enterTx = 104 * (1 - t1);
      const exitTx = -26 * t2;
      const tx = enterTx + exitTx;
      const scale = 0.965 + 0.035 * t1 - 0.055 * t2;
      const enterOpacity = clamp(t1 * 1.45);
      const exitOpacity = 1 - easeOutCubic(t2);
      const opacity = enterOpacity * exitOpacity;
      s1.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scale(${scale.toFixed(4)})`;
      s1.style.opacity = opacity.toFixed(3);
      s1.style.pointerEvents = t1 >= 0.5 && t2 < 0.5 ? 'auto' : 'none';
      const img = s1.querySelector<HTMLElement>('.why-slide-media');
      if (img) {
        const px = 8 * (1 - t1) - 8 * t2;
        img.style.transform = `translate3d(${px.toFixed(2)}%, 0, 0) scale(${(1.06 - 0.04 * t1 + 0.04 * t2).toFixed(4)})`;
      }
    }

    if (s2) {
      const tx = 104 * (1 - t2);
      const scale = 0.965 + 0.035 * t2;
      const opacity = clamp(t2 * 1.45);
      s2.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scale(${scale.toFixed(4)})`;
      s2.style.opacity = opacity.toFixed(3);
      s2.style.pointerEvents = t2 >= 0.5 ? 'auto' : 'none';
      const img = s2.querySelector<HTMLElement>('.why-slide-media');
      if (img) img.style.transform = `translate3d(${(8 * (1 - t2)).toFixed(2)}%, 0, 0) scale(${(1.06 - 0.04 * t2).toFixed(4)})`;
    }

    if (progressBarRef.current) {
      const barScale = clamp(progress);
      progressBarRef.current.style.transform = `scaleX(${(0.08 + 0.92 * barScale).toFixed(4)})`;
    }

    const nextActive = t2 >= 0.45 ? 2 : t1 >= 0.45 ? 1 : 0;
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
      const clamped = Math.max(0, Math.min(2, target));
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
    if (dx < 0 && activeIndex < 2) jumpToSlide(activeIndex + 1);
    else if (dx > 0 && activeIndex > 0) jumpToSlide(activeIndex - 1);
  };

  const themeAttr = activeIndex === 2 ? 'coral' : activeIndex === 1 ? 'aqua' : 'teal';

  return (
    <section
      id="why-it-matters"
      ref={sectionRef}
      data-why-theme={themeAttr}
      className={isScrollStage ? 'why-glow-section why-scroll-runway' : 'why-glow-section why-compact-section'}
    >
      <div className={isScrollStage ? 'why-sticky-stage' : 'why-compact-stage'}>
        <div className="why-ambient-field" aria-hidden="true">
          <div className="why-orb why-orb-a" />
          <div className="why-orb why-orb-b" />
          <div className="why-orb why-orb-c" />
        </div>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1160px] flex-col justify-center px-4 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-3">
          {/* Header & chapter selector */}
          <div className="mb-3 flex flex-col gap-2 sm:mb-4 lg:mb-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1744]">
                Why It Matters
              </p>
              <p className="mt-1 text-xs font-medium text-[#171717]/65 sm:text-[13px]">
                {isScrollStage
                  ? 'Scroll to reveal each challenge across the card'
                  : 'Swipe or use the arrows to step through each challenge'}
              </p>
            </div>

            <div className="no-scrollbar flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-[#009C9C]/18 bg-[#F0FAF9]/92 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_18px_-8px_rgba(0,128,128,0.18)] backdrop-blur-md">
              {CHAPTER_LABELS.map((label, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => jumpToSlide(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#009C9C] sm:text-[13px] ${
                      isActive
                        ? idx === 2
                          ? 'bg-[#FF1744] text-white shadow-[0_6px_18px_-4px_rgba(255,23,68,0.52)]'
                          : 'bg-[#009C9C] text-white shadow-[0_6px_18px_-4px_rgba(0,156,156,0.5)]'
                        : 'text-[#243b38] hover:bg-white/90 hover:text-[#008080]'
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
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      ref={(el) => {
                        slideRefs.current[idx] = el;
                      }}
                      className={`why-slide-layer ${idx === 0 ? 'is-initial' : ''}`}
                      aria-hidden={activeIndex !== idx}
                    >
                      {renderSlideContent(idx)}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-hidden">
                  <div
                    className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
                  >
                    {[0, 1, 2].map((idx) => (
                      <div key={idx} className="w-full shrink-0" aria-hidden={activeIndex !== idx}>
                        {renderSlideContent(idx)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom glowing progress rail & prev/next controls */}
          <div className="mt-3 flex items-center justify-between gap-4 lg:mt-3.5">
            <div className="flex flex-1 items-center gap-4">
              <span className="font-display text-xs font-black tabular-nums text-black">
                0{activeIndex + 1}
                <span className="mx-1 text-[#171717]/25">/</span>
                <span className="text-[#171717]/45">03</span>
              </span>

              <div className="why-progress-track">
                {isScrollStage ? (
                  <div ref={progressBarRef} className="why-progress-fill" data-theme={themeAttr} />
                ) : (
                  <div
                    className="why-progress-fill"
                    data-theme={themeAttr}
                    style={{
                      transform: `scaleX(${((activeIndex + 1) / 3).toFixed(4)})`,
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
                aria-label="Previous card"
                className="why-arrow-btn"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => jumpToSlide(activeIndex + 1)}
                disabled={activeIndex === 2}
                aria-label="Next card"
                className="why-arrow-btn"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
