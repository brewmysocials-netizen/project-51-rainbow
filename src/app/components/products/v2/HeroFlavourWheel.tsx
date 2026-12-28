'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ProductCategory } from '@/data/categories';
import { Product } from '@/data/products';
import styles from './ProductsV2.module.css';

// Pause duration (ms) between automatic 1-category advances (360 / 13 deg per step).
const AUTO_TURN_INTERVAL_MS = 2000;

// Target settle duration (~800ms) for a spring-driven turn with a subtle playful overshoot.
const SPRING_TURN_DURATION_MS = 800;

// Toggle previous/next side treats on desktop and tablet (mobile <= 600px always displays 1).
const SHOW_SIDE_CUPS = true;

const STEP_COUNT = 13;

// Analytical spring stiffness/damping scaled from SPRING_TURN_DURATION_MS (~5% overshoot).
const SPRING_OMEGA = 6.8 * (800 / SPRING_TURN_DURATION_MS);
const SPRING_ZETA = 0.68;

// Trimmed WebP natural pixel dimensions (up to 900px tall, never upscaled).
const HERO_WHEEL_DIMS: Record<string, { w: number; h: number }> = {
  scoop: { w: 860, h: 900 },
  falooda: { w: 559, h: 900 },
  thickshakes: { w: 590, h: 900 },
  sundaes: { w: 532, h: 900 },
  cakes: { w: 900, h: 538 },
  waffles: { w: 682, h: 674 },
  'brownie-desserts': { w: 900, h: 688 },
  coco: { w: 606, h: 900 },
  smoothies: { w: 307, h: 900 },
  'fresh-cream': { w: 900, h: 773 },
  milkshakes: { w: 586, h: 900 },
  'live-ice-cream': { w: 686, h: 900 },
  'party-tubs': { w: 835, h: 900 },
};

const RIM_PHRASES = [
  'Scoop happiness',
  "Surat's own since 1980",
  'Scoop happiness',
  "Surat's own since 1980",
  'Scoop happiness',
  "Surat's own since 1980",
  'Scoop happiness',
  "Surat's own since 1980",
];

// Circle center & concentric band radii inside SVG viewBox="0 0 1200 600"
const CX = 600;
const CY = 600;
const R_RIM_TEXT = 561;
const R_ORANGE_TEXT = 474;
const R_SAND_TEXT = 398;

export interface HeroWheelGroup {
  category: ProductCategory;
  leadProduct: Product;
  productCount: number;
}

export interface HeroFlavourWheelProps {
  items: HeroWheelGroup[];
  onSeeAllCategory: (slug: string) => void;
  onScrollNext: () => void;
}

function wrapSignedDeg(deg: number): number {
  let d = ((deg % 360) + 540) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

function getOrangeTitleSize(name: string): number {
  const len = name.length;
  if (len <= 16) return 43;
  if (len <= 22) return 36;
  return 29.5;
}

export default function HeroFlavourWheel({
  items,
  onSeeAllCategory,
  onScrollNext,
}: HeroFlavourWheelProps) {
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cupsStageRef = useRef<HTMLDivElement>(null);
  const rimGroupRef = useRef<SVGGElement>(null);
  const rimPhraseRefs = useRef<(SVGGElement | null)[]>([]);
  const nameGroupRefs = useRef<(SVGGElement | null)[]>([]);
  const countGroupRefs = useRef<(SVGGElement | null)[]>([]);
  const cupSlotRefs = useRef<(HTMLDivElement | null)[]>([]);

  const total = items.length || STEP_COUNT;
  const stepDeg = 360 / total;

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Single spring-driven angle state (degrees) & interaction flags
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const targetStepRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const hasUserStoppedRef = useRef(false);
  const isOffscreenRef = useRef(false);
  const isTabHiddenRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragSuppressClickRef = useRef(false);

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    angleAtStart: number;
    lockedHorizontal: boolean;
    moved: boolean;
  } | null>(null);

  const syncVisualsFromAngle = useCallback(
    (currentAngle: number) => {
      const mobileViewport = typeof window !== 'undefined' && window.innerWidth <= 600;
      const tabletViewport =
        typeof window !== 'undefined' && window.innerWidth > 600 && window.innerWidth <= 900;
      const showSides = SHOW_SIDE_CUPS && !mobileViewport;

      // 1. Purple outer rim counter-rotates slowly and fades phrases cleanly before horizon clip
      const rimDeg = -currentAngle * 0.45;
      if (rimGroupRef.current) {
        rimGroupRef.current.setAttribute(
          'transform',
          `rotate(${rimDeg.toFixed(3)} ${CX} ${CY})`
        );
      }
      RIM_PHRASES.forEach((_, idx) => {
        const phraseEl = rimPhraseRefs.current[idx];
        if (!phraseEl) return;
        const absRimPos = Math.abs(wrapSignedDeg(idx * 45 + rimDeg));
        const rimOpacity =
          absRimPos <= 62 ? 1 : Math.max(0, 1 - (absRimPos - 62) / 18);
        phraseEl.style.opacity = rimOpacity.toFixed(3);
      });

      // 2. Curved category titles (orange band) + counts (sand band) cross-fade while sliding
      const titleSpread = mobileViewport ? 1.78 : tabletViewport ? 1.92 : 2.18;
      items.forEach((_, idx) => {
        const diffDeg = wrapSignedDeg(idx * stepDeg - currentAngle);
        const absDiff = Math.abs(diffDeg);

        const nameEl = nameGroupRefs.current[idx];
        if (nameEl) {
          const visualDeg = diffDeg * titleSpread;
          const absV = Math.abs(visualDeg);
          const fadeStart = mobileViewport ? 54 : tabletViewport ? 56 : 64;
          const fadeSpan = mobileViewport ? 22 : 24;
          const opacity =
            absV <= fadeStart
              ? 1 - 0.14 * Math.min(1, absV / fadeStart)
              : Math.max(0, 0.86 * (1 - (absV - fadeStart) / fadeSpan));

          nameEl.setAttribute('transform', `rotate(${visualDeg.toFixed(3)} ${CX} ${CY})`);
          nameEl.style.opacity = opacity.toFixed(3);
          nameEl.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
        }

        const countEl = countGroupRefs.current[idx];
        if (countEl) {
          const countDeg = diffDeg * 1.45;
          const countOpacity = Math.max(0, 1 - absDiff / (stepDeg * 0.52));
          countEl.setAttribute('transform', `rotate(${countDeg.toFixed(3)} ${CX} ${CY})`);
          countEl.style.opacity = countOpacity.toFixed(3);
          countEl.style.visibility = countOpacity > 0.02 ? 'visible' : 'hidden';
        }

        // 3. Products move along the arc on a shared base line, staying upright
        const slotEl = cupSlotRefs.current[idx];
        if (slotEl) {
          const continuousStep = currentAngle / stepDeg;
          const stepDiff = wrapSignedDeg((idx - continuousStep) * stepDeg) / stepDeg;
          const absStep = Math.abs(stepDiff);

          const maxVisible = showSides ? 1.55 : 0.65;
          if (absStep >= maxVisible) {
            slotEl.style.visibility = 'hidden';
            slotEl.style.opacity = '0';
            slotEl.style.pointerEvents = 'none';
            return;
          }

          // Measure actual cups stage & viewport width so side treats stay balanced cleanly
          const cupsWidth = cupsStageRef.current?.clientWidth ?? 920;
          const winW = typeof window !== 'undefined' ? window.innerWidth : cupsWidth;
          const arcSpanX = mobileViewport
            ? 140
            : Math.min(390, Math.min(cupsWidth * 0.205, winW * 0.245));
          const theta = stepDiff * (Math.PI / 6); // +/- 30 deg at stepDiff = +/- 1
          const x = 2 * Math.sin(theta) * arcSpanX;
          const y = -(1 - Math.cos(theta)) * (mobileViewport ? 12 : 24);
          const scale = showSides ? Math.max(0.46, 1 - 0.44 * absStep) : 1 - 0.14 * absStep;

          const opacity = showSides
            ? absStep <= 1.08
              ? 1 - 0.16 * absStep
              : Math.max(0, 0.84 * (1 - (absStep - 1.08) / 0.47))
            : Math.max(0, 1 - absStep / 0.62);

          slotEl.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
          slotEl.style.pointerEvents =
            opacity > 0.35 && (showSides || absStep < 0.45) ? 'auto' : 'none';
          slotEl.style.zIndex = `${20 - Math.round(absStep * 6)}`;
          slotEl.style.opacity = opacity.toFixed(3);
          slotEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(
            2
          )}px, 0px) scale(${scale.toFixed(3)})`;
        }
      });
    },
    [items, stepDeg]
  );

  const ensureSpringRunning = useCallback(() => {
    if (rafRef.current !== null || isDraggingRef.current) return;

    const tick = (now: number) => {
      if (isDraggingRef.current) {
        rafRef.current = null;
        return;
      }

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const targetAngle = targetStepRef.current * stepDeg;

      if (reduced) {
        angleRef.current = targetAngle;
        velocityRef.current = 0;
        syncVisualsFromAngle(targetAngle);
        rafRef.current = null;
        return;
      }

      const rawDt = lastFrameRef.current ? (now - lastFrameRef.current) / 1000 : 1 / 60;
      lastFrameRef.current = now;
      const dt = Math.min(0.032, Math.max(0.001, rawDt));

      // Sub-step integration keeps overshoot identical across 60Hz/120Hz displays
      const subSteps = 2;
      const subDt = dt / subSteps;
      const stiffness = SPRING_OMEGA * SPRING_OMEGA;
      const damping = 2 * SPRING_ZETA * SPRING_OMEGA;

      for (let s = 0; s < subSteps; s++) {
        const displacement = angleRef.current - targetAngle;
        const accel = -stiffness * displacement - damping * velocityRef.current;
        velocityRef.current += accel * subDt;
        angleRef.current += velocityRef.current * subDt;
      }

      syncVisualsFromAngle(angleRef.current);

      const settled =
        Math.abs(angleRef.current - targetAngle) < 0.04 &&
        Math.abs(velocityRef.current) < 0.08;

      if (settled) {
        angleRef.current = targetAngle;
        velocityRef.current = 0;
        syncVisualsFromAngle(targetAngle);
        rafRef.current = null;
      } else {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    lastFrameRef.current = performance.now();
    rafRef.current = window.requestAnimationFrame(tick);
  }, [stepDeg, syncVisualsFromAngle]);

  const stepToTarget = useCallback(
    (nextStep: number, fromUserInteraction: boolean) => {
      if (fromUserInteraction) {
        hasUserStoppedRef.current = true;
      }
      targetStepRef.current = nextStep;
      const wrappedIdx = ((nextStep % total) + total) % total;
      setActiveIndex(wrappedIdx);
      ensureSpringRunning();
    },
    [total, ensureSpringRunning]
  );

  // Sync nav + drip offset so 100svh hero fills exact viewport below navbar, & fade Scroll cue
  useEffect(() => {
    const syncNavOffset = () => {
      const heroEl = heroRef.current;
      const hdr = document.querySelector<HTMLElement>('header');
      if (!heroEl || !hdr) return;

      const hdrH = Math.round(hdr.getBoundingClientRect().height);
      const navMarginBottom = parseFloat(window.getComputedStyle(hdr).marginBottom) || 56;
      const offsetPx = Math.round(hdrH + navMarginBottom);
      heroEl.style.setProperty('--wheel-nav-offset', `${offsetPx}px`);
    };

    let rafScrollId: number | null = null;
    const handleScrollFade = () => {
      if (rafScrollId !== null) return;
      rafScrollId = window.requestAnimationFrame(() => {
        rafScrollId = null;
        setHasScrolled(window.scrollY > 40);
      });
    };

    syncNavOffset();
    handleScrollFade();
    syncVisualsFromAngle(angleRef.current);

    const handleResize = () => {
      syncNavOffset();
      syncVisualsFromAngle(angleRef.current);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScrollFade, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScrollFade);
      if (rafScrollId !== null) window.cancelAnimationFrame(rafScrollId);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [syncVisualsFromAngle]);

  // Pause when off-screen or tab hidden; automatic 2s advance unless stopped/paused
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        isOffscreenRef.current = !entry.isIntersecting;
      },
      { threshold: 0.15 }
    );
    io.observe(heroEl);

    const handleVisibility = () => {
      isTabHiddenRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const timer = window.setInterval(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (
        reduced ||
        hasUserStoppedRef.current ||
        isHoveredRef.current ||
        isFocusedRef.current ||
        isDraggingRef.current ||
        isOffscreenRef.current ||
        isTabHiddenRef.current
      ) {
        return;
      }
      stepToTarget(targetStepRef.current + 1, false);
    }, AUTO_TURN_INTERVAL_MS);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(timer);
    };
  }, [stepToTarget]);

  const stopAutoOnEngage = useCallback(() => {
    hasUserStoppedRef.current = true;
  }, []);

  // Drag / Swipe handlers along the turntable stage (never hijack CTA buttons/links)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest(`.${styles.wheelCtaCol}`)) return;
    hasUserStoppedRef.current = true;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    isDraggingRef.current = true;
    dragSuppressClickRef.current = false;
    velocityRef.current = 0;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      angleAtStart: angleRef.current,
      lockedHorizontal: false,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds || e.pointerId !== ds.pointerId) return;

    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;

    if (!ds.lockedHorizontal) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.1) {
        ds.lockedHorizontal = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Safe fallback if capture is unavailable
        }
      } else if (e.pointerType !== 'mouse') {
        // Yield vertical touch gesture to page scroll
        isDraggingRef.current = false;
        dragStateRef.current = null;
        ensureSpringRunning();
        return;
      } else {
        return;
      }
    }

    if (Math.abs(dx) > 6) {
      ds.moved = true;
      dragSuppressClickRef.current = true;
    }

    const now = performance.now();
    const dt = Math.max(0.008, (now - ds.lastTime) / 1000);
    const pixelsPerStep = typeof window !== 'undefined' && window.innerWidth <= 600 ? 130 : 195;
    const nextAngle = ds.angleAtStart - (dx / pixelsPerStep) * stepDeg;
    velocityRef.current = -((e.clientX - ds.lastX) / pixelsPerStep) * (stepDeg / dt);
    ds.lastX = e.clientX;
    ds.lastTime = now;

    angleRef.current = nextAngle;
    syncVisualsFromAngle(nextAngle);
  };

  const handlePointerFinish = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds || e.pointerId !== ds.pointerId) return;

    dragStateRef.current = null;
    isDraggingRef.current = false;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (!ds.moved) {
      ensureSpringRunning();
      return;
    }

    // Add slight flick projection from release velocity so quick swipes turn one step cleanly
    const projectedAngle = angleRef.current + velocityRef.current * 0.14;
    const snappedStep = Math.round(projectedAngle / stepDeg);
    stepToTarget(snappedStep, true);

    window.setTimeout(() => {
      dragSuppressClickRef.current = false;
    }, 60);
  };

  const handleWheelKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      stepToTarget(targetStepRef.current + 1, true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      stepToTarget(targetStepRef.current - 1, true);
    }
  };

  const handleCupClick = (idx: number) => {
    if (dragSuppressClickRef.current) return;
    hasUserStoppedRef.current = true;

    const currentWrapped = ((targetStepRef.current % total) + total) % total;
    if (idx === currentWrapped) {
      onSeeAllCategory(items[idx].category.slug);
      return;
    }

    const diffSteps = Math.round(
      wrapSignedDeg((idx - currentWrapped) * stepDeg) / stepDeg
    );
    stepToTarget(targetStepRef.current + diffSteps, true);
  };

  const activeItem = items[activeIndex] ?? items[0];
  const prevIdx = (activeIndex - 1 + total) % total;
  const nextIdx = (activeIndex + 1) % total;
  const nextNextIdx = (activeIndex + 2) % total;

  const preloadItems = useMemo(() => {
    const indices = new Set<number>([0, 1, 2, prevIdx, nextIdx, nextNextIdx]);
    return Array.from(indices)
      .map((i) => items[i])
      .filter((item): item is HeroWheelGroup => Boolean(item));
  }, [items, prevIdx, nextIdx, nextNextIdx]);

  if (!activeItem) return null;

  return (
    <section
      ref={heroRef}
      className={styles.wheelHero}
      aria-label="51 Rainbow Flavour Collections"
      onPointerEnter={() => {
        isHoveredRef.current = true;
      }}
      onPointerLeave={() => {
        isHoveredRef.current = false;
      }}
      onTouchStart={stopAutoOnEngage}
      onFocusCapture={() => {
        isFocusedRef.current = true;
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          isFocusedRef.current = false;
        }
      }}
    >
      {/* Single stable H1 for SEO (does not re-announce when decorative wheel auto-turns) */}
      <h1 className={styles.srOnly}>
        51 Rainbow Ice Cream — 13 Handcrafted Collections, Surat&apos;s Own Since 1980
      </h1>

      <div
        ref={stageRef}
        className={styles.wheelStageShell}
        tabIndex={0}
        role="region"
        aria-roledescription="category turntable"
        aria-label="Browse 13 flavour collections with left and right arrow keys or by dragging"
        onKeyDown={handleWheelKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerFinish}
        onPointerCancel={handlePointerFinish}
      >
        <div className={styles.wheelVisualWrap}>
          {/* Concentric Arch Artwork (aria-hidden so auto-turns are silent for screen readers) */}
          <div className={styles.wheelBackdropWrap} aria-hidden="true">
          <svg
            viewBox="0 0 1200 600"
            className={styles.wheelArchSvg}
            preserveAspectRatio="xMidYMax meet"
          >
            <defs>
              <path
                id="wheel-rim-arc"
                d={`M ${CX - R_RIM_TEXT} ${CY} A ${R_RIM_TEXT} ${R_RIM_TEXT} 0 0 1 ${
                  CX + R_RIM_TEXT
                } ${CY}`}
              />
              <path
                id="wheel-orange-arc"
                d={`M ${CX - R_ORANGE_TEXT} ${CY} A ${R_ORANGE_TEXT} ${R_ORANGE_TEXT} 0 0 1 ${
                  CX + R_ORANGE_TEXT
                } ${CY}`}
              />
              <path
                id="wheel-sand-arc"
                d={`M ${CX - R_SAND_TEXT} ${CY} A ${R_SAND_TEXT} ${R_SAND_TEXT} 0 0 1 ${
                  CX + R_SAND_TEXT
                } ${CY}`}
              />
              <clipPath id="wheel-upper-clip">
                <rect x="0" y="0" width="1200" height="600" />
              </clipPath>
            </defs>

            <g clipPath="url(#wheel-upper-clip)">
              {/* Purple Outer Rim */}
              <circle cx={CX} cy={CY} r={592} fill="#6D5686" />
              {/* Orange Category Ring */}
              <circle cx={CX} cy={CY} r={540} fill="#F1592B" />
              {/* Sand Flavour-Count Ring */}
              <circle cx={CX} cy={CY} r={432} fill="#F6E9D5" />
              {/* Cream Stage Center */}
              <circle cx={CX} cy={CY} r={378} fill="#FFFCEE" />

              {/* Counter-rotating Purple Outer Rim Labels */}
              <g ref={rimGroupRef}>
                {RIM_PHRASES.map((phrase, idx) => (
                  <g
                    key={`rim-phrase-${idx}`}
                    ref={(el) => {
                      rimPhraseRefs.current[idx] = el;
                    }}
                    transform={`rotate(${idx * 45} ${CX} ${CY})`}
                  >
                    <text
                      fill="#FFFCEE"
                      fontSize="18"
                      fontWeight="700"
                      letterSpacing="0.02em"
                      style={{
                        fontFamily:
                          'var(--font-recoleta-full), "Recoleta", Georgia, serif',
                      }}
                    >
                      <textPath
                        href="#wheel-rim-arc"
                        startOffset="50%"
                        textAnchor="middle"
                      >
                        {phrase}
                      </textPath>
                    </text>
                  </g>
                ))}
              </g>

              {/* Sliding & Cross-fading Category Names along Orange Band */}
              {items.map((item, idx) => (
                <g
                  key={`cat-arc-name-${item.category.slug}`}
                  ref={(el) => {
                    nameGroupRefs.current[idx] = el;
                  }}
                >
                  <text
                    fill="#FFFCEE"
                    fontSize={getOrangeTitleSize(item.category.name)}
                    fontWeight="400"
                    style={{ fontFamily: 'var(--font-shrikhand), serif' }}
                  >
                    <textPath
                      href="#wheel-orange-arc"
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      {item.category.name}
                    </textPath>
                  </text>
                </g>
              ))}

              {/* Sliding & Cross-fading Flavour Counts along Sand Band */}
              {items.map((item, idx) => (
                <g
                  key={`cat-arc-count-${item.category.slug}`}
                  ref={(el) => {
                    countGroupRefs.current[idx] = el;
                  }}
                >
                  <text
                    fill="#6D5686"
                    fontSize="24"
                    fontWeight="400"
                    style={{ fontFamily: 'var(--font-shrikhand), serif' }}
                  >
                    <textPath
                      href="#wheel-sand-arc"
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      {item.productCount}{' '}
                      {item.productCount === 1 ? 'flavour' : 'flavours'}
                    </textPath>
                  </text>
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Upright Product Slots Moving Along Arc on One Baseline */}
        <div ref={cupsStageRef} className={styles.wheelCupsStage}>
          {items.map((item, idx) => {
            const isCenter = idx === activeIndex;
            const dims = HERO_WHEEL_DIMS[item.category.slug] ?? { w: 720, h: 900 };
            const imgSrc = `/images/products-hero-wheel/${item.category.slug}.webp`;
            const shouldEagerLoad =
              idx < 3 || idx === prevIdx || idx === nextIdx || idx === nextNextIdx;

            return (
              <div
                key={`wheel-cup-slot-${item.category.slug}`}
                ref={(el) => {
                  cupSlotRefs.current[idx] = el;
                }}
                className={styles.wheelCupSlot}
                aria-hidden={isCenter ? undefined : true}
              >
                <button
                  type="button"
                  onClick={() => handleCupClick(idx)}
                  tabIndex={isCenter || idx === prevIdx || idx === nextIdx ? 0 : -1}
                  aria-label={
                    isCenter
                      ? `See all ${item.productCount} ${item.category.name} treats`
                      : `Show ${item.category.name}`
                  }
                  className={styles.wheelCupBtn}
                >
                  <Image
                    src={imgSrc}
                    alt={
                      isCenter
                        ? `${item.leadProduct.name} from ${item.category.name}`
                        : ''
                    }
                    width={dims.w}
                    height={dims.h}
                    unoptimized
                    priority={idx < 3}
                    loading={shouldEagerLoad ? 'eager' : 'lazy'}
                    draggable={false}
                    className={styles.wheelCupImg}
                    sizes="(max-width: 600px) 320px, (max-width: 1024px) 380px, 520px"
                  />
                </button>
              </div>
            );
          })}
          <div className={styles.wheelBaselineRule} aria-hidden="true" />
        </div>
        </div>

        {/* Bottom-Right CTAs on Desktop / Centered Below Cup on Tablet & Phone */}
        <div className={styles.wheelCtaCol}>
          <button
            type="button"
            className={styles.wheelPrimaryCta}
            onClick={() => {
              stopAutoOnEngage();
              onSeeAllCategory(activeItem.category.slug);
            }}
          >
            See all {activeItem.productCount} {activeItem.category.name}
          </button>

          <Link
            href="/storelocator"
            className={styles.wheelSecondaryCta}
            onClick={stopAutoOnEngage}
          >
            Find a parlour
          </Link>
        </div>

        {/* Hidden preload cache for upcoming step targets so transitions never flash blank */}
        <div className={styles.wheelPreloadCache} aria-hidden="true">
          {preloadItems.map((item) => {
            const dims = HERO_WHEEL_DIMS[item.category.slug] ?? { w: 720, h: 900 };
            return (
              <Image
                key={`wheel-preload-${item.category.slug}`}
                src={`/images/products-hero-wheel/${item.category.slug}.webp`}
                alt=""
                width={dims.w}
                height={dims.h}
                unoptimized
                priority
                loading="eager"
                sizes="520px"
              />
            );
          })}
        </div>
      </div>

      {/* Bottom-centre Scroll arrow (fades cleanly after scrolling) */}
      <div className={styles.wheelBottomBar}>
        <button
          type="button"
          onClick={onScrollNext}
          className={`${styles.scrollCueBtn} ${
            hasScrolled ? styles.scrollCueHidden : ''
          }`}
          aria-label="Scroll to pick your mood and explore all flavours"
        >
          <span>Scroll</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>
    </section>
  );
}
