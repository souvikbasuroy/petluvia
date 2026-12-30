import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import WhyItMatters from './WhyItMatters';
import OurSolution from './OurSolution';
import AppShowcase from './AppShowcase';
import ReviewsSection from './ReviewsSection';
import './landing.css';

interface MosaicColumn {
  id: string;
  cells: string[];
}

const MOSAIC_COLUMNS: MosaicColumn[] = [
  {
    id: 'x3',
    cells: [
      'tile-ph i-dog tile-blue',
      'tile-ph i-kitten tile-blue',
      'tile-ph i-turtle tile-dark',
      'tile-ph i-rabbit tile-yellow',
      'tile-ph i-budgie tile-yellow',
    ],
  },
  {
    id: 'x2',
    cells: [
      'tile-ph i-hamster tile-yellow',
      'tile-ph i-cat tile-cream',
      'tile-ph i-puppy tile-cream',
      'tile-ph i-guineapig tile-red',
      'tile-ph i-bird tile-blue',
    ],
  },
  {
    id: 'x1',
    cells: [
      'tile-ph i-fish tile-blue',
      'tile-ph i-dog tile-yellow',
      'tile-ph i-budgie tile-red',
      'tile-ph i-rabbit tile-cream',
      'tile-ph i-kitten tile-cream',
    ],
  },
  {
    id: 'c1',
    cells: [
      'tile-ph i-puppy tile-red',
      'tile-ph i-rabbit tile-yellow',
      'tile-ph i-dog tile-cream',
      'tile-ph i-turtle tile-blue',
      'tile-ph i-cat tile-red',
    ],
  },
  {
    id: 'c2',
    cells: [
      'tile-ph i-guineapig tile-yellow',
      'tile-ph i-bird tile-cream',
      'tile-ph i-hamster tile-dark',
      'tile-ph i-kitten tile-blue',
      'tile-ph i-budgie tile-red',
    ],
  },
  {
    id: 'c3',
    cells: [
      'tile-ph i-turtle tile-blue',
      'tile-ph i-cat tile-cream',
      'tile-ph i-fish tile-blue',
      'tile-ph i-puppy tile-yellow',
      'tile-ph i-rabbit tile-red',
    ],
  },
];

declare global {
  interface Window {
    fit?: () => void;
  }
}

export default function LandingPage({ onAdopt }: { onAdopt: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLParagraphElement>(null);
  const actsRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollToTop = () => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const closeOnDesktop = () => {
      if (window.innerWidth >= 1024) setMenuOpen(false);
    };
    window.addEventListener('resize', closeOnDesktop);
    return () => window.removeEventListener('resize', closeOnDesktop);
  }, []);

  useLayoutEffect(() => {
    const syncNavHeight = () => {
      const nav = document.querySelector('.landing-site-nav');
      if (nav) {
        const h = Math.round(nav.getBoundingClientRect().height);
        if (h > 0) document.documentElement.style.setProperty('--hh', `${h}px`);
      }
      window.fit?.();
    };
    syncNavHeight();
    window.addEventListener('resize', syncNavHeight);
    window.addEventListener('orientationchange', syncNavHeight);
    return () => {
      window.removeEventListener('resize', syncNavHeight);
      window.removeEventListener('orientationchange', syncNavHeight);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('intro')) return;

    const EXPO = 'cubic-bezier(.16,1,.3,1)';
    const QUART = 'cubic-bezier(.25,1,.5,1)';
    const HANDOFF = 2.1;
    const CRUISE = 3.42;
    const EXTRA = 8;
    const anims: Animation[] = [];

    const run = (
      el: Element | null,
      kf: Keyframe[],
      dur: number,
      delay: number,
      ease: string
    ) => {
      if (!el) return;
      if (!el.getClientRects().length && !el.classList.contains('mosaic-col')) return;
      anims.push(
        el.animate(kf, {
          duration: dur * 1000,
          delay: delay * 1000,
          easing: ease,
          fill: 'both',
        })
      );
    };

    const fade = (y: number): Keyframe[] => [
      { opacity: 0, transform: `translateY(${y}px)` },
      { opacity: 1, transform: 'none' },
    ];

    run(tagRef.current, fade(10), 0.8, 0.3, QUART);

    const lines = titleRef.current?.querySelectorAll('.ln') ?? [];
    lines.forEach((el, i) => {
      run(el, [{ transform: 'translateY(110%)' }, { transform: 'none' }], 1, 0.3 + i * 0.085, EXPO);
    });

    run(copyRef.current, fade(14), 0.9, 0.72, QUART);

    const actions = actsRef.current ? Array.from(actsRef.current.children) : [];
    actions.forEach((el, i) => {
      run(el, fade(12), 0.8, 0.84 + i * 0.06, QUART);
    });

    const quintOut = (x: number) => 1 - Math.pow(1 - x, 5);

    colRefs.current.forEach((col) => {
      if (!col) return;
      if (col.offsetParent === null && getComputedStyle(col).display === 'none') return;
      const up = /\b(c2|x1|x3)\b/.test(col.className);
      const sign = up ? -1 : 1;
      const end = up ? 0 : -50;
      const kf: Keyframe[] = [];
      const N = 36;
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        const left = HANDOFF * (1 - x);
        kf.push({
          transform: `translate3d(0,${(end + sign * (CRUISE * left + EXTRA * (1 - quintOut(x)))).toFixed(3)}%,0)`,
        });
      }
      anims.push(col.animate(kf, { duration: HANDOFF * 1000, easing: 'linear', fill: 'both' }));
      anims.push(
        col.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 700,
          delay: 100,
          easing: 'ease-out',
          fill: 'both',
        })
      );
    });

    Promise.all(anims.map((a) => a.finished))
      .then(() => {
        root.classList.remove('intro');
        titleRef.current?.classList.remove('masking');
        anims.forEach((a) => a.cancel());
        root.setAttribute('data-entrance', 'done');
      })
      .catch(() => {
        root.classList.remove('intro');
      });
  }, []);

  return (
    <div className="landing-page-root">
      <header className="site-nav landing-site-nav">
        <a className="brand-link" href="#top" aria-label="PETLUVIA Home">
          <img
            src="/assets/images/PetLuvia__A_Little_Love_cd312681.webp"
            alt="PETLUVIA logo"
            className="brand-logo"
            referrerPolicy="no-referrer"
          />
          <span className="brand-wordmark">
            <span className="brand-pet">PET</span>
            <span className="brand-luvia">LUVIA</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          <a href="#why-it-matters" className="nav-link">
            Why It Matters
          </a>
          <a href="#our-solution" className="nav-link">
            Our Solution
          </a>
          <a href="#platform-preview" className="nav-link">
            See Every Page in Action
          </a>
          <a href="#reviews" className="nav-link">
            Reviews
          </a>
          <button
            type="button"
            className="nav-adopt-cta"
            onClick={() => onAdopt()}
          >
            <span>Adopt a Friend</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </nav>

        <button
          type="button"
          className="nav-menu-btn"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-primary-nav"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? (
            <X className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
          )}
        </button>

        {menuOpen && (
          <nav id="mobile-primary-nav" className="nav-mobile-drawer" aria-label="Mobile navigation">
            <a
              href="#why-it-matters"
              className="nav-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              <span>Why It Matters</span>
              <ArrowRight className="h-4 w-4 text-[#009c9c]" aria-hidden="true" />
            </a>
            <a
              href="#our-solution"
              className="nav-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              <span>Our Solution</span>
              <ArrowRight className="h-4 w-4 text-[#009c9c]" aria-hidden="true" />
            </a>
            <a
              href="#platform-preview"
              className="nav-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              <span>See Every Page in Action</span>
              <ArrowRight className="h-4 w-4 text-[#ff9800]" aria-hidden="true" />
            </a>
            <a
              href="#reviews"
              className="nav-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              <span>Reviews</span>
              <ArrowRight className="h-4 w-4 text-[#ff1744]" aria-hidden="true" />
            </a>
            <button
              type="button"
              className="nav-mobile-adopt"
              onClick={() => {
                setMenuOpen(false);
                onAdopt();
              }}
            >
              <span>Adopt a Friend</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </button>
          </nav>
        )}
      </header>

      <section id="top" className="hero-viewport">
        <div className="stage">
          <div className="mosaic-grid" aria-hidden="true">
            {MOSAIC_COLUMNS.map((col, colIndex) => (
              <div
                key={col.id}
                ref={(el) => {
                  colRefs.current[colIndex] = el;
                }}
                className={`mosaic-col ${col.id}`}
              >
                {col.cells.map((cls, i) => (
                  <div key={`${col.id}-a-${i}`} className={`mosaic-cell ${cls}`} />
                ))}
                {col.cells.map((cls, i) => (
                  <div key={`${col.id}-b-${i}`} className={`mosaic-cell ${cls}`} />
                ))}
              </div>
            ))}
          </div>

          <main className="hero">
            <div className="hero-tag" ref={tagRef}>
              A little <span className="hero-tag-accent">love</span> changes a life.
            </div>
            <h1
              ref={titleRef}
              className="hero-title masking"
              aria-label="Every Little Life Deserves a Big Love."
            >
              <span className="l" aria-hidden="true">
                <span className="ln">
                  <span className="ln-black">Every</span> Little
                </span>
              </span>
              <span className="l" aria-hidden="true">
                <span className="ln">
                  Life <span className="ln-black">Deserves</span>
                </span>
              </span>
              <span className="l" aria-hidden="true">
                <span className="ln ln-accent">a Big Love.</span>
              </span>
            </h1>
            <p className="hero-copy" ref={copyRef}>
              From playful puppies and curious kittens to beautiful birds and gentle rabbits, every animal deserves kindness, care, and a place to call home. Find your companion, give hope, and make a difference.
            </p>
            <div className="hero-acts" ref={actsRef}>
              <a className="pet-pill" href="#" onClick={(e) => { e.preventDefault(); onAdopt(); }}>
                Adopt a Friend
              </a>
              <a
                className="pet-tick"
                href="#"
                aria-label="Adopt a Friend"
                onClick={(e) => { e.preventDefault(); onAdopt(); }}
              >
                <ArrowRight strokeWidth={2.4} aria-hidden="true" />
              </a>
            </div>
          </main>
        </div>
      </section>

      <WhyItMatters />

      <OurSolution />

      <AppShowcase />

      <ReviewsSection />

      <footer className="footer-3d landing-footer">
        <div className="footer-3d-inner relative z-10 mx-auto max-w-7xl px-4 pt-10 pb-8 sm:px-8 md:px-10 lg:px-16">
          <div className="footer-3d-deck grid gap-8 p-6 sm:p-8 md:grid-cols-2 md:items-start lg:grid-cols-12 lg:items-center lg:gap-10 lg:p-10">
            <div className="md:col-span-2 lg:col-span-5">
              <a
                href="#top"
                className="footer-3d-logo-link inline-flex items-center gap-4 whitespace-nowrap"
                aria-label="PETLUVIA Home"
              >
                <span className="footer-3d-logo-tile grid h-16 w-16 shrink-0 place-items-center p-1.5">
                  <img
                    src="/assets/images/PetLuvia__A_Little_Love_cd312681.webp"
                    alt="PETLUVIA logo"
                    className="h-full w-full object-contain mix-blend-multiply"
                    referrerPolicy="no-referrer"
                  />
                </span>
                <span>
                  <span className="font-display block text-2xl font-black uppercase leading-none tracking-[-0.04em] sm:text-3xl">
                    <span className="text-[#2ce0df]">PET</span>
                    <span className="text-[#ff335c]">LUVIA</span>
                  </span>
                  <span className="mt-1.5 block text-xs font-semibold tracking-[0.04em] text-slate-700">
                    A little love changes a life.
                  </span>
                </span>
              </a>
              <p className="mt-6 max-w-sm text-sm leading-[1.7] text-slate-700 sm:text-[15px]">
                Bringing pet owners, adopters, rescuers, volunteers, and shelters together so every little life gets a chance at a loving home.
              </p>
            </div>

            <nav
              aria-label="Footer"
              className="flex flex-col gap-3 md:col-span-1 lg:col-span-3 lg:border-l lg:border-[#009c9c]/15 lg:pl-10"
            >
              <span className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#007f80]">
                Explore
              </span>
              <a href="#top" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]">
                <ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" />
                <span>Home</span>
              </a>
              <a href="#why-it-matters" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]">
                <ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" />
                <span>Why It Matters</span>
              </a>
              <a href="#our-solution" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]">
                <ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" />
                <span>Our Solution</span>
              </a>
              <a href="#platform-preview" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]">
                <ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" />
                <span>See Every Page in Action</span>
              </a>
              <a href="#reviews" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]">
                <ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" />
                <span>Reviews</span>
              </a>
            </nav>

            <div className="footer-3d-creator w-full md:col-span-1 lg:col-span-4">
              <p className="footer-3d-eyebrow">Created by</p>
              <a
                href="https://www.linkedin.com/in/souvik-basu-roy"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-3d-creator-link"
                aria-label="Souvik Basu Roy on LinkedIn (opens in a new tab)"
              >
                <span>Souvik Basu Roy</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <p className="footer-3d-creator-caption">PETLUVIA creator</p>
            </div>
          </div>

          <div className="footer-3d-bottom-bar flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5">
            <p className="footer-3d-copyright m-0 text-sm font-semibold">© 2026 PETLUVIA · All rights reserved.</p>
            <button
              type="button"
              onClick={scrollToTop}
              className="footer-3d-top-btn px-5 py-2.5 text-sm whitespace-nowrap"
            >
              <ArrowUp className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              <span>Back to Top</span>
            </button>
          </div>
        </div>

        <div className="footer-3d-media" aria-hidden="true">
          <video
            className="footer-3d-video"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            tabIndex={-1}
          >
            <source
              src="/assets/videos/Animate_playing_and_going_images_061b8b3d.mp4"
              type="video/mp4"
            />
          </video>
        </div>
      </footer>
    </div>
  );
}
