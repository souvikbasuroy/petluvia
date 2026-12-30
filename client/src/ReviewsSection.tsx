import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';

interface CustomerReview {
  id: string;
  name: string;
  role: string;
  petLabel: string;
  quote: string;
  src: string;
  alt: string;
  objectPosition: string;
  accent: string;
  softBg: string;
  glowRgba: string;
}

const REVIEWS: CustomerReview[] = [
  {
    id: 'aditya',
    name: 'Aditya',
    role: 'Rabbit Lover',
    petLabel: 'Cozy evening with bunny',
    quote:
      "Honestly, this picture reminds me that happiness doesn't always come from big things. Sometimes, it's just a quiet evening, a little warmth, and a tiny friend sitting beside you. I love how PETLUVIA celebrates these beautiful little bonds between humans and animals. Every pet deserves this kind of love, patience, and care. ❤️🐰",
    src: '/assets/images/Cozy%20Study%20Evening%20with%20Rabbit.webp',
    alt: 'Aditya smiling warmly at a small white rabbit on his wooden study desk during a snowy evening',
    objectPosition: '50% 36%',
    accent: '#ff9800',
    softBg: '#fff8ec',
    glowRgba: 'rgba(255, 152, 0, 0.42)',
  },
  {
    id: 'riya',
    name: 'Riya',
    role: 'Bird Lover',
    petLabel: 'Balcony morning with parrot',
    quote:
      "There's something so beautiful about the bond we share with our little feathered friends. Every morning, my parrot fills my home with happiness, tiny conversations, and endless surprises. It's amazing how such a little soul can bring so much joy into our lives. Thank you, PETLUVIA, for celebrating these special connections. 💚🦜",
    src: '/assets/images/Snowy%20Balcony%20Portrait%20with%20Parrot.webp',
    alt: 'Riya smiling on a candlelit balcony while holding her green ringneck parrot on her finger',
    objectPosition: '50% 36%',
    accent: '#009c9c',
    softBg: '#f0faf9',
    glowRgba: 'rgba(0, 180, 180, 0.42)',
  },
  {
    id: 'ankit',
    name: 'Ankit',
    role: 'Proud Pet Parent',
    petLabel: 'Snowy playtime with husky',
    quote:
      "Watching my children grow up with our furry best friend is one of the greatest joys of my life. The laughter, the little hugs, and those snowy playtime memories are moments I wish I could keep forever. He's not just our pet anymore; he's a part of our family. Every home deserves a bond this beautiful. ❤️🐾",
    src: '/assets/images/Snowy%20Playground%20Fun%20with%20Husky.webp',
    alt: 'Two laughing children hugging their white husky dog in the snow beside a lit playground',
    objectPosition: '50% 66%',
    accent: '#ff1744',
    softBg: '#fff3f6',
    glowRgba: 'rgba(255, 23, 68, 0.38)',
  },
  {
    id: 'meera',
    name: 'Meera',
    role: 'Cat Mom',
    petLabel: 'Vanity moments with cat',
    quote:
      "Getting ready is always more fun when my little companion refuses to leave my side! 🥹💕 She sits beside me, watches everything I do, and somehow makes even the simplest moments feel special. She's my little shadow, my comfort, and my sweetest source of happiness. Life is so much more beautiful with her around!",
    src: '/assets/images/Glamorous%20Winter%20Vanity%20with%20Cat.webp',
    alt: 'Meera smiling in front of a glowing vanity mirror while her fluffy white cat looks up beside her',
    objectPosition: '46% 42%',
    accent: '#ff1744',
    softBg: '#fff4f6',
    glowRgba: 'rgba(255, 23, 68, 0.38)',
  },
];

const RING_ITEMS = [...REVIEWS, ...REVIEWS].map((item, idx) => ({
  ...item,
  ringKey: `${item.id}-${idx}`,
  sourceIndex: idx % REVIEWS.length,
}));

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'mote' | 'star' | 'orb';
  phase: number;
  twinkleSpeed: number;
  rotation: number;
  rotSpeed: number;
}

const PARTICLE_COLORS = [
  '#ffffff',
  '#ffffff',
  '#fff4c4',
  '#ffd166',
  '#ff9800',
  '#ff5a36',
  '#ff1744',
  '#7bf7f7',
  '#00d4d4',
];

function wrapMod(value: number, mod: number): number {
  return ((value % mod) + mod) % mod;
}

function getCardMetrics(stageWidth: number) {
  if (stageWidth < 1024) {
    const cardW = Math.max(296, Math.min(368, Math.round(stageWidth * 0.455)));
    return { cardW, cardH: 492, gap: 32, stride: cardW + 32 };
  }
  const cardW = 420;
  return { cardW, cardH: 446, gap: 44, stride: cardW + 44 };
}

function drawFourPointStar(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  angle: number
) {
  context.save();
  context.translate(cx, cy);
  context.rotate(angle);
  context.beginPath();
  for (let k = 0; k < 8; k++) {
    const r = k % 2 === 0 ? outerR : innerR;
    const theta = (k * Math.PI) / 4;
    const px = Math.cos(theta) * r;
    const py = Math.sin(theta) * r;
    if (k === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
  context.restore();
}

function MobileReviewsStage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const burstRef = useRef(0);

  const step = useCallback((dir: -1 | 1) => {
    setActiveIndex((prev) => (prev + dir + REVIEWS.length) % REVIEWS.length);
    burstRef.current = 1;
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % REVIEWS.length);
      burstRef.current = 1;
    }, 6200);
    return () => window.clearInterval(id);
  }, [isPaused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 360;
    const height = 128;

    const resize = () => {
      const parent = canvas.parentElement;
      width = Math.max(240, parent?.clientWidth || 360);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const particles: Particle[] = [];
    const midY = height / 2;
    let spawnAcc = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const spawn = (burst: boolean) => {
      const x = 16 + Math.random() * (width - 32);
      const goUp = Math.random() < 0.5;
      const dir = goUp ? -1 : 1;
      const roll = Math.random();
      const kind: Particle['kind'] = roll < 0.24 ? 'star' : roll < 0.4 ? 'orb' : 'mote';
      const speedY =
        kind === 'star'
          ? (18 + Math.random() * (burst ? 78 : 52))
          : kind === 'orb'
          ? (14 + Math.random() * 44)
          : (22 + Math.random() * (burst ? 92 : 64));

      const color =
        kind === 'star' && Math.random() < 0.65
          ? '#ffffff'
          : PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];

      particles.push({
        x,
        y: midY + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 28,
        vy: dir * speedY,
        size:
          kind === 'star'
            ? 3.8 + Math.random() * (burst ? 5.2 : 3.8)
            : kind === 'orb'
            ? 2.2 + Math.random() * 3
            : 1.0 + Math.random() * 2.1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.9,
        color,
        kind,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 6 + Math.random() * 10,
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 2.4,
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let burst = false;
      if (burstRef.current > 0) {
        burst = true;
        burstRef.current = 0;
        for (let b = 0; b < 32; b++) {
          if (particles.length < 220) spawn(true);
        }
      }

      spawnAcc += (burst ? 160 : 72) * dt;
      while (spawnAcc >= 1) {
        spawnAcc -= 1;
        if (particles.length < 180) spawn(false);
      }

      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy *= Math.pow(0.35, dt);
        p.rotation += p.rotSpeed * dt;

        const t = p.life / p.maxLife;
        const fadeIn = Math.min(1, t * 7);
        const fadeOut = Math.pow(1 - t, 1.3);
        const twinkle = 0.55 + 0.45 * Math.sin(p.phase + p.life * p.twinkleSpeed);
        const alpha = fadeIn * fadeOut * twinkle;

        if (p.kind === 'star') {
          const outerR = p.size * (0.78 + 0.42 * twinkle) * (1 - t * 0.2);
          ctx.globalAlpha = Math.max(0, alpha * 0.45);
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.arc(p.x, p.y, outerR * 1.15, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 1.05));
          ctx.fillStyle = p.color;
          drawFourPointStar(ctx, p.x, p.y, outerR, outerR * 0.24, p.rotation);
        } else if (p.kind === 'orb') {
          const r = p.size * (1 - t * 0.35);
          ctx.globalAlpha = Math.max(0, alpha * 0.42);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.85, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = Math.max(0, alpha * 0.85);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.6, r * 0.55), 0, Math.PI * 2);
          ctx.fill();
        } else {
          const r = p.size * (1 - t * 0.3);
          ctx.globalAlpha = Math.max(0, alpha * 0.9);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, r), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsPaused(true);
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    step(dx < 0 ? 1 : -1);
  };

  const current = REVIEWS[activeIndex];

  return (
    <div className="relative z-10 mt-9 px-4">
      <div
        className="reviews-mobile-card mx-auto max-w-[440px] touch-pan-y overflow-hidden rounded-[26px] border border-[#009c9c]/18 bg-white"
        style={{
          boxShadow: `0 24px 52px -24px ${current.glowRgba}`,
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          swipeStartRef.current = null;
        }}
        onTouchEnd={() => {
          window.setTimeout(() => setIsPaused(false), 4500);
        }}
      >
        <div className="relative h-[285px] w-full overflow-hidden bg-[#0d2122]">
          {REVIEWS.map((review, idx) => {
            const active = idx === activeIndex;
            return (
              <div
                key={review.id}
                aria-hidden={!active}
                className={`reviews-mobile-pane ${active ? 'is-active' : ''}`}
              >
                <img
                  src={review.src}
                  alt={review.alt}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  style={{ objectPosition: review.objectPosition }}
                />
                <div className="reviews-photo-scrim" aria-hidden="true" />
                <div className="reviews-photo-caption bottom-7">
                  <p className="font-display text-xl font-black leading-tight text-white">
                    {review.name}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white/90">
                    {review.role} · {review.petLabel}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="reviews-mobile-beam-wrap" aria-hidden="true">
          <canvas ref={canvasRef} className="reviews-mobile-canvas" />
          <div className="reviews-hbeam-prism" />
          <div className="reviews-hbeam-aura" />
          <div className="reviews-hbeam-core" />
          <span className="reviews-hbeam-flare reviews-hbeam-flare-l" />
          <span className="reviews-hbeam-flare reviews-hbeam-flare-c" />
          <span className="reviews-hbeam-flare reviews-hbeam-flare-r" />
        </div>

        <div
          className="relative px-5 pt-8 pb-6"
          style={{
            background: `linear-gradient(155deg, #ffffff 0%, ${current.softBg} 100%)`,
          }}
        >
          <div
            className="reviews-comment-glow"
            style={{
              background: `radial-gradient(circle at 100% 0%, ${current.glowRgba} 0%, transparent 65%)`,
            }}
            aria-hidden="true"
          />

          <div key={current.id} className="reviews-mobile-copy relative z-10">
            <div className="flex items-center gap-1" aria-label="5 out of 5 stars">
              {Array.from({ length: 5 }).map((_, starIdx) => (
                <Star
                  key={starIdx}
                  className="h-4 w-4 fill-[#ff9800] text-[#ff9800]"
                  aria-hidden="true"
                />
              ))}
            </div>

            <blockquote className="mt-4 text-[14.5px] leading-[1.68] text-[#171717]/92">
              &ldquo;{current.quote}&rdquo;
            </blockquote>

            <div className="mt-5 flex items-center gap-3 border-t border-black/8 pt-4">
              <img
                src={current.src}
                alt=""
                aria-hidden="true"
                draggable={false}
                referrerPolicy="no-referrer"
                className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"
                style={{ objectPosition: current.objectPosition }}
              />
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-black leading-snug text-black">
                  — {current.name},{' '}
                  <span style={{ color: current.accent }}>{current.role}</span>
                </p>
                <p className="text-xs font-medium text-[#171717]/58">{current.petLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-7 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            setIsPaused(true);
            step(-1);
          }}
          aria-label="Previous review"
          className="why-arrow-btn h-11 w-11"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
        <span className="font-display min-w-[48px] text-center text-xs font-black tabular-nums text-[#171717]/60">
          0{activeIndex + 1} / 0{REVIEWS.length}
        </span>
        <button
          type="button"
          onClick={() => {
            setIsPaused(true);
            step(1);
          }}
          aria-label="Next review"
          className="why-arrow-btn h-11 w-11"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        Showing review by {current.name}, {current.role}.
      </p>
    </div>
  );
}

export default function ReviewsSection() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const photoRefs = useRef<Array<HTMLDivElement | null>>([]);
  const reviewRefs = useRef<Array<HTMLDivElement | null>>([]);
  const edgeRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const offsetRef = useRef(0);
  const targetOffsetRef = useRef<number | null>(null);
  const velocityRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragIntentRef = useRef<'none' | 'horizontal' | 'vertical'>('none');
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragPointerIdRef = useRef<number | null>(null);
  const dragLastXRef = useRef(0);
  const dragLastTimeRef = useRef(0);
  const activeIdxRef = useRef(0);
  const metricsRef = useRef(getCardMetrics(1280));
  const stageWidthRef = useRef(1280);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqMobile = window.matchMedia('(max-width: 639px)');
    const sync = () => {
      setReducedMotion(mqMotion.matches);
      setIsMobile(mqMobile.matches);
    };
    sync();
    mqMotion.addEventListener('change', sync);
    mqMobile.addEventListener('change', sync);
    return () => {
      mqMotion.removeEventListener('change', sync);
      mqMobile.removeEventListener('change', sync);
    };
  }, []);

  const focusReview = useCallback((index: number) => {
    const { cardW, stride } = metricsRef.current;
    const beamX = stageWidthRef.current / 2;
    const gapFromBeam = stageWidthRef.current < 640 ? 14 : 28;
    const desiredLeft = beamX - cardW - gapFromBeam;
    const loopLen = REVIEWS.length * stride;

    const baseTarget = index * stride - desiredLeft;
    const current = offsetRef.current;
    let delta = wrapMod(baseTarget - current, loopLen);
    if (delta > loopLen / 2) delta -= loopLen;
    targetOffsetRef.current = current + delta;
    velocityRef.current = 0;
    activeIdxRef.current = index;
    setActiveIndex(index);
  }, []);

  const stepReview = useCallback(
    (dir: -1 | 1) => {
      const next = (activeIdxRef.current + dir + REVIEWS.length) % REVIEWS.length;
      focusReview(next);
    },
    [focusReview]
  );

  useEffect(() => {
    if (reducedMotion || isMobile) return;

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let stageH = stage.clientHeight || 500;
    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(400, rect.height);
      stageWidthRef.current = w;
      stageH = h;
      const metrics = getCardMetrics(w);
      metricsRef.current = metrics;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cardRefs.current.forEach((el) => {
        if (!el) return;
        el.style.width = `${metrics.cardW}px`;
        el.style.height = `${metrics.cardH}px`;
        el.style.marginTop = `${-metrics.cardH / 2}px`;
      });
    };

    updateSize();

    const { cardW } = metricsRef.current;
    offsetRef.current = -stageWidthRef.current / 2 + cardW * 0.42;

    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);

    const CRUISE_SPEED = 52;
    let rafId = 0;
    let lastTime = performance.now();
    let spawnAcc = 0;

    const spawnParticle = (
      beamX: number,
      intensity: number,
      cardTop: number,
      cardBottom: number,
      burstBiasPhoto: boolean
    ) => {
      const spreadY = cardBottom - cardTop;
      const inCardBand = Math.random() < (intensity > 1 ? 0.8 : 0.48);
      const y = inCardBand
        ? cardTop + Math.random() * spreadY
        : 10 + Math.random() * (stageH - 20);

      const goRight = burstBiasPhoto ? Math.random() < 0.68 : Math.random() < 0.52;
      const dir = goRight ? 1 : -1;
      const roll = Math.random();
      const kind: Particle['kind'] = roll < 0.2 ? 'star' : roll < 0.36 ? 'orb' : 'mote';
      const speedX =
        kind === 'star'
          ? (18 + Math.random() * 115) * (0.7 + intensity * 0.3)
          : kind === 'orb'
          ? (12 + Math.random() * 82) * (0.7 + intensity * 0.25)
          : (24 + Math.random() * 175) * (0.7 + intensity * 0.38);

      const color =
        kind === 'star' && Math.random() < 0.65
          ? '#ffffff'
          : PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];

      particlesRef.current.push({
        x: beamX + (Math.random() - 0.5) * 18,
        y,
        vx: dir * speedX,
        vy: (Math.random() - 0.5) * (kind === 'star' ? 38 : 32),
        size:
          kind === 'star'
            ? 3.8 + Math.random() * (intensity > 1 ? 5.6 : 4.2)
            : kind === 'orb'
            ? 2.6 + Math.random() * 3.8
            : 1.0 + Math.random() * (intensity > 1 ? 2.5 : 1.9),
        life: 0,
        maxLife:
          kind === 'star'
            ? 0.75 + Math.random() * 1.15
            : kind === 'orb'
            ? 0.8 + Math.random() * 1.2
            : 0.45 + Math.random() * 0.95,
        color,
        kind,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 6 + Math.random() * 10,
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 2.2,
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const w = stageWidthRef.current;
      const beamX = w / 2;
      const metrics = metricsRef.current;
      const ringTotal = RING_ITEMS.length * metrics.stride;

      if (isDraggingRef.current) {
        // Updated by pointermove
      } else if (targetOffsetRef.current !== null) {
        const diff = targetOffsetRef.current - offsetRef.current;
        if (Math.abs(diff) < 0.6) {
          offsetRef.current = targetOffsetRef.current;
          targetOffsetRef.current = null;
        } else {
          offsetRef.current += diff * Math.min(1, dt * 6.5);
        }
      } else if (Math.abs(velocityRef.current) > 1.5) {
        offsetRef.current += velocityRef.current * dt;
        velocityRef.current *= Math.pow(0.06, dt);
      } else if (!isHoveredRef.current) {
        offsetRef.current += CRUISE_SPEED * dt;
      }

      let crossingIntensity = 0;
      let nearestLeftIndex = activeIdxRef.current;
      let bestLeftDist = Infinity;

      const startPad = metrics.stride;
      for (let i = 0; i < RING_ITEMS.length; i++) {
        const cardEl = cardRefs.current[i];
        const photoEl = photoRefs.current[i];
        const reviewEl = reviewRefs.current[i];
        const edgeEl = edgeRefs.current[i];
        if (!cardEl || !photoEl || !reviewEl || !edgeEl) continue;

        const rawX = i * metrics.stride - offsetRef.current;
        const wrappedX = wrapMod(rawX + startPad + beamX, ringTotal) - startPad - beamX;
        const x = wrappedX;
        const right = x + metrics.cardW;

        cardEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;

        const leftCut = Math.max(0, Math.min(metrics.cardW, beamX - x));
        const rightCut = Math.max(0, Math.min(metrics.cardW, right - beamX));

        photoEl.style.clipPath = `inset(0px 0px 0px ${leftCut.toFixed(2)}px)`;
        reviewEl.style.clipPath = `inset(0px ${rightCut.toFixed(2)}px 0px 0px)`;

        if (leftCut > 2 && rightCut > 2) {
          crossingIntensity = Math.max(crossingIntensity, 1.8);
          edgeEl.style.opacity = '1';
          edgeEl.style.transform = `translate3d(${(leftCut - 2).toFixed(2)}px, 0, 0)`;
        } else {
          edgeEl.style.opacity = '0';
        }

        const cardCenter = x + metrics.cardW * 0.5;
        if (cardCenter <= beamX + metrics.cardW * 0.15) {
          const dist = Math.abs(beamX - metrics.cardW * 0.52 - cardCenter);
          if (dist < bestLeftDist) {
            bestLeftDist = dist;
            nearestLeftIndex = RING_ITEMS[i].sourceIndex;
          }
        }
      }

      if (nearestLeftIndex !== activeIdxRef.current) {
        activeIdxRef.current = nearestLeftIndex;
        setActiveIndex(nearestLeftIndex);
      }

      const isPhone = w < 640;
      const isTablet = w >= 640 && w < 1024;
      const maxParticles = isPhone ? 360 : isTablet ? 520 : 760;
      const cardTop = (stageH - metrics.cardH) / 2;
      const cardBottom = cardTop + metrics.cardH;
      const baseRate = isPhone ? 96 : isTablet ? 120 : 145;
      const burstRate = isPhone ? 190 : isTablet ? 250 : 310;
      const spawnRate = crossingIntensity > 0 ? burstRate : baseRate;
      spawnAcc += spawnRate * dt;
      while (spawnAcc >= 1) {
        spawnAcc -= 1;
        if (particlesRef.current.length < maxParticles) {
          spawnParticle(beamX, crossingIntensity || 0.85, cardTop, cardBottom, crossingIntensity > 0);
        }
      }

      ctx.clearRect(0, 0, w, stageH);
      const nextParticles: Particle[] = [];
      for (let i = 0; i < particlesRef.current.length; i++) {
        const p = particlesRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) continue;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.28, dt);
        p.rotation += p.rotSpeed * dt;

        const t = p.life / p.maxLife;
        const fadeIn = Math.min(1, t * 7);
        const fadeOut = Math.pow(1 - t, 1.35);
        const twinkle = 0.58 + 0.42 * Math.sin(p.phase + p.life * p.twinkleSpeed);
        const alpha = fadeIn * fadeOut * twinkle;

        if (p.kind === 'star') {
          const outerR = p.size * (0.75 + 0.45 * twinkle) * (1 - t * 0.25);
          ctx.globalAlpha = Math.max(0, alpha * 0.45);
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.arc(p.x, p.y, outerR * 1.15, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 1.05));
          ctx.fillStyle = p.color;
          drawFourPointStar(ctx, p.x, p.y, outerR, outerR * 0.24, p.rotation);
        } else if (p.kind === 'orb') {
          const r = p.size * (1 - t * 0.35);
          ctx.globalAlpha = Math.max(0, alpha * 0.42);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = Math.max(0, alpha * 0.85);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.6, r * 0.55), 0, Math.PI * 2);
          ctx.fill();
        } else {
          const r = p.size * (1 - t * 0.3);
          ctx.globalAlpha = Math.max(0, alpha * 0.9);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, r), 0, Math.PI * 2);
          ctx.fill();
        }
        nextParticles.push(p);
      }
      ctx.globalAlpha = 1;
      particlesRef.current = nextParticles;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reducedMotion, isMobile]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    dragLastXRef.current = e.clientX;
    dragLastTimeRef.current = performance.now();
    dragPointerIdRef.current = e.pointerId;
    dragIntentRef.current = 'none';
    targetOffsetRef.current = null;
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    if (dragIntentRef.current === 'none') {
      const totalDx = Math.abs(e.clientX - dragStartRef.current.x);
      const totalDy = Math.abs(e.clientY - dragStartRef.current.y);
      if (totalDx < 6 && totalDy < 6) return;
      if (totalDy > totalDx * 1.1) {
        dragIntentRef.current = 'vertical';
        return;
      }
      dragIntentRef.current = 'horizontal';
      isDraggingRef.current = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (dragIntentRef.current !== 'horizontal') return;
    const now = performance.now();
    const dx = e.clientX - dragLastXRef.current;
    const dt = Math.max(0.004, (now - dragLastTimeRef.current) / 1000);
    offsetRef.current -= dx;
    velocityRef.current = -dx / dt;
    dragLastXRef.current = e.clientX;
    dragLastTimeRef.current = now;
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerIdRef.current === e.pointerId) {
      dragPointerIdRef.current = null;
    }
    dragIntentRef.current = 'none';
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    velocityRef.current = Math.max(-900, Math.min(900, velocityRef.current));
  };

  const currentReview = REVIEWS[activeIndex];

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="reviews-section relative w-full overflow-x-clip py-16 sm:py-20 lg:py-28"
    >
      <div className="reviews-ambient" aria-hidden="true">
        <div className="reviews-orb reviews-orb-a" />
        <div className="reviews-orb reviews-orb-b" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-5 text-center sm:px-8 md:px-10">
        <p className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-[#008080]">
          Heartfelt Stories
        </p>
        <h2
          id="reviews-heading"
          className="font-display mt-3 text-[clamp(2rem,4.6vw,3.85rem)] font-black leading-[1.02] tracking-[-0.04em] text-black [text-wrap:balance]"
        >
          Every Moment Turns Into <span className="text-[#ff1744]">Love.</span>
        </h2>
        <p className="mx-auto mt-3.5 max-w-2xl text-[14.5px] leading-[1.68] text-[#171717]/75 sm:mt-4 sm:text-[17px]">
          Real snapshots from our pet community glide through the glowing stream and reveal the heartfelt words behind every bond.
        </p>
      </div>

      {reducedMotion ? null : isMobile ? (
        <MobileReviewsStage />
      ) : (
        <div className="relative z-10 mt-10 w-full sm:mt-14">
          <div className="relative mx-auto mb-4 flex max-w-5xl items-center justify-between gap-2 px-4 sm:mb-5 sm:px-10">
            <span className="font-display whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.12em] text-[#008080] sm:text-[11px] sm:tracking-[0.16em]">
              ← Their Words Emerge
            </span>

            <span className="font-display whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.12em] text-[#ff1744] sm:text-[11px] sm:tracking-[0.16em]">
              Pet Moments →
            </span>
          </div>

          <div
            ref={stageRef}
            className={`reviews-stage ${isDragging ? 'is-dragging' : ''}`}
            onMouseEnter={() => {
              isHoveredRef.current = true;
            }}
            onMouseLeave={() => {
              isHoveredRef.current = false;
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
          >
            <div className="reviews-track" aria-live="off">
              {RING_ITEMS.map((item, i) => (
                <div
                  key={item.ringKey}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className="reviews-card-slot"
                >
                  <div
                    ref={(el) => {
                      photoRefs.current[i] = el;
                    }}
                    className="reviews-layer reviews-layer-photo"
                    style={{
                      boxShadow: `0 22px 46px -22px ${item.glowRgba}`,
                    }}
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      style={{ objectPosition: item.objectPosition }}
                    />
                    <div className="reviews-photo-scrim" aria-hidden="true" />
                    <div className="reviews-photo-caption">
                      <p className="font-display text-lg font-black leading-tight text-white">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white/85">
                        {item.role} · {item.petLabel}
                      </p>
                    </div>
                  </div>

                  <div
                    ref={(el) => {
                      reviewRefs.current[i] = el;
                    }}
                    className="reviews-layer reviews-layer-comment"
                    style={{
                      background: `linear-gradient(145deg, #ffffff 0%, ${item.softBg} 100%)`,
                      borderColor: `${item.accent}38`,
                      boxShadow: `0 22px 46px -24px ${item.glowRgba}`,
                    }}
                  >
                    <div
                      className="reviews-comment-glow"
                      style={{
                        background: `radial-gradient(circle at 100% 0%, ${item.glowRgba} 0%, transparent 62%)`,
                      }}
                      aria-hidden="true"
                    />

                    <div className="relative z-10 flex h-full flex-col justify-between p-5 lg:p-7">
                      <div>
                        <div className="flex items-center gap-1" aria-label="5 out of 5 stars">
                          {Array.from({ length: 5 }).map((_, starIdx) => (
                            <Star
                              key={starIdx}
                              className="h-4 w-4 fill-[#ff9800] text-[#ff9800]"
                              aria-hidden="true"
                            />
                          ))}
                        </div>

                        <blockquote className="mt-3.5 text-[13.5px] leading-[1.58] text-[#171717]/90 lg:mt-4 lg:text-[15px] lg:leading-[1.68]">
                          &ldquo;{item.quote}&rdquo;
                        </blockquote>
                      </div>

                      <div className="mt-5 flex items-center gap-3.5 border-t border-black/8 pt-4">
                        <img
                          src={item.src}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"
                          style={{ objectPosition: item.objectPosition }}
                        />
                        <div className="min-w-0">
                          <p className="font-display truncate text-[15px] font-black text-black">
                            — {item.name}, <span style={{ color: item.accent }}>{item.role}</span>
                          </p>
                          <p className="text-xs font-medium text-[#171717]/55">
                            {item.petLabel}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={(el) => {
                      edgeRefs.current[i] = el;
                    }}
                    className="reviews-beam-seam"
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>

            <canvas ref={canvasRef} className="reviews-particle-canvas" aria-hidden="true" />

            <div className="reviews-beam-line" aria-hidden="true">
              <span className="reviews-beam-prism" />
              <span className="reviews-beam-aura" />
              <span className="reviews-beam-core" />
              <span className="reviews-beam-flare reviews-beam-flare-top" />
              <span className="reviews-beam-flare reviews-beam-flare-mid" />
              <span className="reviews-beam-flare reviews-beam-flare-bottom" />
            </div>

            <div className="reviews-fade-left" aria-hidden="true" />
            <div className="reviews-fade-right" aria-hidden="true" />
          </div>

          <div className="relative z-10 mx-auto mt-9 flex items-center justify-center gap-3 px-6">
            <button
              type="button"
              onClick={() => stepReview(-1)}
              aria-label="Previous review"
              className="why-arrow-btn h-11 w-11"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepReview(1)}
              aria-label="Next review"
              className="why-arrow-btn h-11 w-11"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          <p className="sr-only" aria-live="polite">
            Showing review by {currentReview.name}, {currentReview.role}.
          </p>
        </div>
      )}

      {reducedMotion && (
        <div className="relative z-10 mx-auto mt-12 max-w-6xl px-6 md:px-10">
          <div className="grid gap-8 md:grid-cols-2">
            {REVIEWS.map((review) => (
              <article
                key={review.id}
                className="grid overflow-hidden rounded-[26px] border border-[#009c9c]/15 bg-white shadow-[0_20px_48px_-24px_rgba(0,128,128,0.22)] sm:grid-cols-5"
              >
                <div className="sm:col-span-2">
                  <img
                    src={review.src}
                    alt={review.alt}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-64 w-full object-cover sm:h-full"
                    style={{ objectPosition: review.objectPosition }}
                  />
                </div>
                <div className="flex flex-col justify-between p-6 sm:col-span-3">
                  <div>
                    <div className="flex items-center gap-1" aria-label="5 out of 5 stars">
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className="h-4 w-4 fill-[#ff9800] text-[#ff9800]"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <blockquote className="mt-3 text-sm leading-[1.68] text-[#171717]/88">
                      &ldquo;{review.quote}&rdquo;
                    </blockquote>
                  </div>
                  <p className="font-display mt-5 text-sm font-black text-black">
                    — {review.name}, <span style={{ color: review.accent }}>{review.role}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
