'use client';

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import { ProductCategory } from '@/data/categories';
import { Product } from '@/data/products';
import styles from './ProductsV2.module.css';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const BOTTOM_RIM_PHRASE = "Scoop happiness \u2726 Surat's own since 1980";
const BOTTOM_RIM_REPEAT_COUNT = 7;

// Pause duration (ms) between automatic category steps (360 / 13 deg per step).
const AUTO_TURN_INTERVAL_MS = 2000;

/** Wait after the user lets go, before the wheel turns by itself again. */
const RESUME_AFTER_USER_MS = 2000;

// Maximum time (ms) to wait for fonts and first 3 eager images before starting anyway.
const ASSET_WAIT_MAX_MS = 4000;

// Target settle duration (~800ms) for a spring-driven turn with a subtle playful overshoot.
const SPRING_TURN_DURATION_MS = 800;

// Toggle previous/next side treats across desktop, tablet, and phone. Set false to show 1.
const SHOW_SIDE_CUPS = true;

const STEP_COUNT = 13;

// Ring rotation directions viewed at top of arch (+1 = clockwise / right, -1 = anticlockwise / left).
const PURPLE_RING_DIRECTION = 1; // Outer purple ring & motto move RIGHT (clockwise)
const ORANGE_RING_DIRECTION = -1; // Middle orange ring & category names (+ products) move LEFT (anticlockwise)
const SAND_RING_DIRECTION = 1; // Inner sand ring & flavour counts move RIGHT (clockwise)

// Ring rotation speeds & angular spread constants.
const PURPLE_RING_SPEED_DEG_PER_SEC = 6; // Slow continuous clockwise turn for outer purple ring
const PURPLE_RING_DRAG_COUPLING = 0.28; // Additional purple follow ratio during drag, swipe & key turns
const BOTTOM_RIM_SCROLL_DIRECTION = 1; // +1 scrolls bottom purple motto rightwards with the outer ring
const BOTTOM_RIM_SPEED_PX_PER_SEC = 48; // Gentle rightwards marquee speed matching the outer purple ring
const ORANGE_DESKTOP_SPREAD = 1.52; // Flank spread keeping long adjacent titles clear of bottom rim on 1366px
const ORANGE_PORTRAIT_SPREAD = 1.25;
const SAND_DESKTOP_SPREAD = 1.4; // Flavour count step spread opposite the category ring
const SAND_PORTRAIT_SPREAD = 1.15;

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

/** The category's own picture, or its first product when it has none. */
function wheelPicture({ category, leadProduct }: HeroWheelGroup) {
  const src = category.composition || leadProduct.image;
  const known = src.startsWith('/images/products-hero-wheel/') && HERO_WHEEL_DIMS[category.slug];
  return { src, dims: known || { w: 720, h: 900 } };
}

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

// Desktop wide arch geometry (viewBox="0 0 1440 920"): outer purple ring starts at y=0
// (32px below drip), meets both left (0) and right (1440) viewport edges, and clips cleanly
// onto a flat baseline 48px above viewport bottom across desktop aspect ratios.
const D_CX = 720;
const D_CY = 800;
const D_R_PURPLE = 800;
const D_R_ORANGE = 758;
const D_R_SAND = 666;
const D_R_CREAM = 618;
const D_R_RIM_TEXT = 779;
const D_R_ORANGE_TEXT = 708;
const D_R_SAND_TEXT = 640;

// Portrait arch geometry (top semicircle dome viewBox="0 0 600 300" + seamless vertical legs below):
// outer purple ring touches y=0 (20px below drip), left (0) and right (600), with legs aligned flat.
const P_CX = 300;
const P_CY = 300;
const P_R_RIM_TEXT = 285;
const P_R_ORANGE_TEXT = 235;
const P_R_SAND_TEXT = 186;

export interface HeroWheelGroup {
  category: ProductCategory;
  leadProduct: Product;
  productCount: number;
}

export interface HeroFlavourWheelProps {
  items: HeroWheelGroup[];
  onSeeAllCategory: (slug: string) => void;
}

function wrapSignedDeg(deg: number): number {
  let d = ((deg % 360) + 540) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

function getDesktopOrangeSize(name: string): number {
  const len = name.length;
  if (len <= 16) return 46;
  if (len <= 22) return 39;
  return 32;
}

function getPortraitOrangeSize(name: string): number {
  const len = name.length;
  if (len <= 16) return 30;
  if (len <= 22) return 25;
  return 20.5;
}

function getSsrArcClass(idx: number, total: number, isDesktop: boolean): string {
  if (idx === 0) return styles.ssrArcCenter;
  if (idx === 1) return isDesktop ? styles.ssrArcNext : styles.ssrArcHidden;
  if (idx === total - 1) return isDesktop ? styles.ssrArcPrev : styles.ssrArcHidden;
  return styles.ssrArcHidden;
}

function getSsrCountClass(idx: number): string {
  return idx === 0 ? styles.ssrCountCenter : styles.ssrCountHidden;
}

function getSsrSlotClass(idx: number, total: number): string {
  if (idx === 0) return styles.ssrSlotCenter;
  if (idx === 1) return SHOW_SIDE_CUPS ? styles.ssrSlotNext : styles.ssrSlotHidden;
  if (idx === total - 1) return SHOW_SIDE_CUPS ? styles.ssrSlotPrev : styles.ssrSlotHidden;
  return styles.ssrSlotHidden;
}

export default function HeroFlavourWheel({
  items,
  onSeeAllCategory,
}: HeroFlavourWheelProps) {
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const visualWrapRef = useRef<HTMLDivElement>(null);
  const cupsStageRef = useRef<HTMLDivElement>(null);

  const dAbovePurpleRectRef = useRef<SVGRectElement>(null);
  const dAboveOrangeRectRef = useRef<SVGRectElement>(null);
  const dAboveSandRectRef = useRef<SVGRectElement>(null);
  const dBottomPurpleBarRef = useRef<SVGRectElement>(null);
  const dBottomOrangeBarRef = useRef<SVGRectElement>(null);
  const dBottomSandBarRef = useRef<SVGRectElement>(null);

  const rimMarqueeInnerRef = useRef<HTMLDivElement>(null);
  const rimMarqueeTrackRef = useRef<HTMLDivElement>(null);

  const dRimGroupRef = useRef<SVGGElement>(null);
  const dRimPhraseRefs = useRef<(SVGGElement | null)[]>([]);
  const dNameRefs = useRef<(SVGGElement | null)[]>([]);
  const dCountRefs = useRef<(SVGGElement | null)[]>([]);

  const pRimGroupRef = useRef<SVGGElement>(null);
  const pRimPhraseRefs = useRef<(SVGGElement | null)[]>([]);
  const pNameRefs = useRef<(SVGGElement | null)[]>([]);
  const pCountRefs = useRef<(SVGGElement | null)[]>([]);

  const cupSlotRefs = useRef<(HTMLDivElement | null)[]>([]);

  const total = items.length || STEP_COUNT;
  const stepDeg = 360 / total;

  const [activeIndex, setActiveIndex] = useState(0);

  // Single spring-driven angle for stepped rings + continuous angle accumulators for outer purple rims
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const targetStepRef = useRef(0);
  const purpleIdleDegRef = useRef(0);
  const bottomMarqueePxRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const isAssetsReadyRef = useRef(false);
  const isOffscreenRef = useRef(false);
  const isTabHiddenRef = useRef(false);
  const isDraggingRef = useRef(false);
  const nextTurnAtRef = useRef(Number.POSITIVE_INFINITY);
  const dragSuppressClickRef = useRef(false);
  const removeDragListenersRef = useRef<(() => void) | null>(null);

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
      const winW = typeof window !== 'undefined' ? window.innerWidth : 1440;
      const winH = typeof window !== 'undefined' ? window.innerHeight : 900;
      const isPortrait = winW <= 900 && winH > winW;
      const isHandheld = winW <= 1024; // phones and tablets

      // 1. Outer purple ring & motto move clockwise (to the RIGHT at top of arch)
      const rimDeg =
        purpleIdleDegRef.current +
        PURPLE_RING_DIRECTION * currentAngle * PURPLE_RING_DRAG_COUPLING;

      if (dRimGroupRef.current) {
        dRimGroupRef.current.style.transform = `rotate(${rimDeg.toFixed(3)}deg)`;
      }
      if (pRimGroupRef.current) {
        pRimGroupRef.current.style.transform = `rotate(${rimDeg.toFixed(3)}deg)`;
      }

      RIM_PHRASES.forEach((_, idx) => {
        const dPhrase = dRimPhraseRefs.current[idx];
        if (dPhrase) {
          const absRimPos = Math.abs(wrapSignedDeg(idx * 45 + rimDeg));
          const rimOpacity =
            absRimPos <= 56 ? 1 : Math.max(0, 1 - (absRimPos - 56) / 14);
          dPhrase.style.opacity = rimOpacity.toFixed(3);
        }

        const pPhrase = pRimPhraseRefs.current[idx];
        if (pPhrase) {
          const absRimPos = Math.abs(wrapSignedDeg(idx * 45 + rimDeg));
          const rimOpacity =
            absRimPos <= 62 ? 1 : Math.max(0, 1 - (absRimPos - 62) / 18);
          pPhrase.style.opacity = rimOpacity.toFixed(3);
        }
      });

      // 2. Orange ring (+ products) moves LEFT and Sand ring moves RIGHT on forward step
      items.forEach((_, idx) => {
        const advanceDeg = wrapSignedDeg(currentAngle - idx * stepDeg);
        const absAdvance = Math.abs(advanceDeg);

        // Middle orange category names: move LEFT (anticlockwise) when stepping forward
        const dNameEl = dNameRefs.current[idx];
        if (dNameEl) {
          const visualDeg =
            ORANGE_RING_DIRECTION * advanceDeg * ORANGE_DESKTOP_SPREAD;
          const absV = Math.abs(visualDeg);
          const opacity =
            absV <= 48
              ? 1 - 0.14 * Math.min(1, absV / 48)
              : Math.max(0, 0.86 * (1 - (absV - 48) / 14));
          dNameEl.style.transform = `rotate(${visualDeg.toFixed(3)}deg)`;
          dNameEl.style.opacity = opacity.toFixed(3);
          dNameEl.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
        }

        // Inner sand flavour count: moves RIGHT (clockwise) opposite the orange ring
        const dCountEl = dCountRefs.current[idx];
        if (dCountEl) {
          const countDeg = SAND_RING_DIRECTION * advanceDeg * SAND_DESKTOP_SPREAD;
          const countOpacity = Math.max(0, 1 - absAdvance / (stepDeg * 0.48));
          dCountEl.style.transform = `rotate(${countDeg.toFixed(3)}deg)`;
          dCountEl.style.opacity = countOpacity.toFixed(3);
          dCountEl.style.visibility = countOpacity > 0.02 ? 'visible' : 'hidden';
        }

        // Portrait orange ring category names: move LEFT (anticlockwise) when stepping forward
        const pNameEl = pNameRefs.current[idx];
        if (pNameEl) {
          const pVisualDeg =
            ORANGE_RING_DIRECTION * advanceDeg * ORANGE_PORTRAIT_SPREAD;
          const pOpacity = Math.max(0, 1 - absAdvance / (stepDeg * 0.48));
          pNameEl.style.transform = `rotate(${pVisualDeg.toFixed(3)}deg)`;
          pNameEl.style.opacity = pOpacity.toFixed(3);
          pNameEl.style.visibility = pOpacity > 0.02 ? 'visible' : 'hidden';
        }

        // Portrait sand flavour count: moves RIGHT (clockwise) opposite the orange ring
        const pCountEl = pCountRefs.current[idx];
        if (pCountEl) {
          const pCountDeg = SAND_RING_DIRECTION * advanceDeg * SAND_PORTRAIT_SPREAD;
          const pCountOpacity = Math.max(0, 1 - absAdvance / (stepDeg * 0.48));
          pCountEl.style.transform = `rotate(${pCountDeg.toFixed(3)}deg)`;
          pCountEl.style.opacity = pCountOpacity.toFixed(3);
          pCountEl.style.visibility = pCountOpacity > 0.02 ? 'visible' : 'hidden';
        }

        // 3. Products move LEFT in lockstep with orange category names on flat baseline.
        // Phones and tablets (<= 1024px): show only the single centred product with clean sequential handoff.
        const slotEl = cupSlotRefs.current[idx];
        if (slotEl) {
          const stepDiff = advanceDeg / stepDeg;
          const absStep = Math.abs(stepDiff);
          const showSides = SHOW_SIDE_CUPS && !isHandheld;

          if (!showSides) {
            const singleHalfSpan = 0.48;
            if (absStep >= singleHalfSpan) {
              slotEl.style.visibility = 'hidden';
              slotEl.style.opacity = '0';
              slotEl.style.pointerEvents = 'none';
              return;
            }

            const cupsWidth = cupsStageRef.current?.clientWidth ?? winW;
            const travelX =
              ORANGE_RING_DIRECTION * stepDiff * (cupsWidth * 0.24);
            const y = isPortrait
              ? -(1 - Math.cos(stepDiff * (Math.PI / 6))) * 6
              : 0;
            const progress = absStep / singleHalfSpan;
            const scale = 1 - 0.1 * progress;
            const opacity = Math.max(0, 1 - Math.pow(progress, 1.35));

            slotEl.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
            slotEl.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
            slotEl.style.zIndex = '20';
            slotEl.style.opacity = opacity.toFixed(3);
            slotEl.style.transform = `translate3d(${travelX.toFixed(2)}px, ${y.toFixed(
              2
            )}px, 0px) scale(${scale.toFixed(3)})`;
            return;
          }

          const maxVisible = 1.55;
          if (absStep >= maxVisible) {
            slotEl.style.visibility = 'hidden';
            slotEl.style.opacity = '0';
            slotEl.style.pointerEvents = 'none';
            return;
          }

          const cupsWidth = cupsStageRef.current?.clientWidth ?? winW;
          const arcSpanX = Math.min(410, cupsWidth * 0.21);

          const theta = ORANGE_RING_DIRECTION * stepDiff * (Math.PI / 6);
          const x = 2 * Math.sin(theta) * arcSpanX;
          const y = 0;
          const sideMinScale = 0.56;
          const scale = Math.max(sideMinScale, 1 - (1 - sideMinScale) * absStep);

          const opacity =
            absStep <= 1.08
              ? 1 - 0.14 * absStep
              : Math.max(0, 0.86 * (1 - (absStep - 1.08) / 0.47));

          slotEl.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
          slotEl.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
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

  const canRun = useCallback(
    () =>
      isAssetsReadyRef.current &&
      !isOffscreenRef.current &&
      !isTabHiddenRef.current,
    []
  );

  const waitForNextTurn = useCallback((ms: number) => {
    nextTurnAtRef.current = performance.now() + ms;
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const ensureLoopRunning = useCallback(() => {
    if (rafRef.current !== null || isDraggingRef.current) return;

    const tick = (now: number) => {
      rafRef.current = null; // First line: never leave a stale frame id

      if (isDraggingRef.current) {
        return;
      }

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Single clock controls auto-stepping every 2s (skipped under reduced motion)
      if (!reduced && canRun() && now >= nextTurnAtRef.current) {
        const nextStep = targetStepRef.current + 1;
        targetStepRef.current = nextStep;
        nextTurnAtRef.current = now + AUTO_TURN_INTERVAL_MS;
        const wrappedIdx = ((nextStep % total) + total) % total;
        setActiveIndex(wrappedIdx);
      }

      const targetAngle = targetStepRef.current * stepDeg;

      if (reduced) {
        angleRef.current = targetAngle;
        velocityRef.current = 0;
        syncVisualsFromAngle(targetAngle);
        if (rimMarqueeInnerRef.current) {
          rimMarqueeInnerRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        }
        return;
      }

      const rawDt = lastFrameRef.current ? (now - lastFrameRef.current) / 1000 : 1 / 60;
      lastFrameRef.current = now;
      const dt = Math.min(0.032, Math.max(0.001, rawDt));

      // Outer purple ring & bottom purple rim scroll slowly rightwards (clockwise)
      const shouldSpinPurple = canRun();

      if (shouldSpinPurple) {
        purpleIdleDegRef.current =
          (purpleIdleDegRef.current +
            PURPLE_RING_DIRECTION * PURPLE_RING_SPEED_DEG_PER_SEC * dt) %
          360;

        const trackW = rimMarqueeTrackRef.current?.offsetWidth ?? 0;
        if (trackW > 0 && rimMarqueeInnerRef.current) {
          bottomMarqueePxRef.current =
            (bottomMarqueePxRef.current +
              BOTTOM_RIM_SCROLL_DIRECTION * BOTTOM_RIM_SPEED_PX_PER_SEC * dt) %
            trackW;
          const shiftX = bottomMarqueePxRef.current - trackW;
          rimMarqueeInnerRef.current.style.transform = `translate3d(${shiftX.toFixed(
            2
          )}px, 0px, 0px)`;
        }
      }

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

      const springSettled =
        Math.abs(angleRef.current - targetAngle) < 0.04 &&
        Math.abs(velocityRef.current) < 0.08;

      if (springSettled) {
        angleRef.current = targetAngle;
        velocityRef.current = 0;
      }

      syncVisualsFromAngle(angleRef.current);

      if (canRun() || (!springSettled && !isTabHiddenRef.current)) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    lastFrameRef.current = performance.now();
    rafRef.current = window.requestAnimationFrame(tick);
  }, [canRun, total, stepDeg, syncVisualsFromAngle]);

  const wake = useCallback(() => {
    stopLoop();
    if (!canRun()) return;
    if (!isDraggingRef.current) waitForNextTurn(AUTO_TURN_INTERVAL_MS);
    ensureLoopRunning();
  }, [stopLoop, canRun, waitForNextTurn, ensureLoopRunning]);

  const stepToTarget = useCallback(
    (nextStep: number) => {
      targetStepRef.current = nextStep;
      const wrappedIdx = ((nextStep % total) + total) % total;
      setActiveIndex(wrappedIdx);
      waitForNextTurn(RESUME_AFTER_USER_MS);
      ensureLoopRunning();
    },
    [total, waitForNextTurn, ensureLoopRunning]
  );

  // Sync nav + lowest drip offset & desktop mitered bottom rim geometry cleanly
  const syncDesktopBottomRim = useCallback(() => {
    const wrap = visualWrapRef.current;
    if (!wrap || wrap.clientWidth <= 0 || wrap.clientHeight <= 0) return;

    const scale = wrap.clientWidth / 1440;
    const vbBottom = wrap.clientHeight / scale;
    const isCompactRim = window.innerHeight <= 520 || window.innerWidth <= 900;
    const purpleH = (isCompactRim ? 18 : 28) / scale;
    const orangeH = (isCompactRim ? 9 : 20) / scale;
    const sandH = (isCompactRim ? 5 : 8) / scale;

    const yPurpleTop = Math.max(220, vbBottom - purpleH);
    const yOrangeTop = Math.max(210, yPurpleTop - orangeH);
    const ySandTop = Math.max(200, yOrangeTop - sandH);

    dAbovePurpleRectRef.current?.setAttribute('height', yPurpleTop.toFixed(2));
    dAboveOrangeRectRef.current?.setAttribute('height', yOrangeTop.toFixed(2));
    dAboveSandRectRef.current?.setAttribute('height', ySandTop.toFixed(2));

    if (dBottomPurpleBarRef.current) {
      dBottomPurpleBarRef.current.setAttribute('y', yPurpleTop.toFixed(2));
      dBottomPurpleBarRef.current.setAttribute(
        'height',
        Math.max(10, vbBottom - yPurpleTop + 12).toFixed(2)
      );
    }
    if (dBottomOrangeBarRef.current) {
      dBottomOrangeBarRef.current.setAttribute('y', yOrangeTop.toFixed(2));
      dBottomOrangeBarRef.current.setAttribute(
        'height',
        (yPurpleTop - yOrangeTop + 2).toFixed(2)
      );
    }
    if (dBottomSandBarRef.current) {
      dBottomSandBarRef.current.setAttribute('y', ySandTop.toFixed(2));
      dBottomSandBarRef.current.setAttribute(
        'height',
        (yOrangeTop - ySandTop + 2).toFixed(2)
      );
    }
  }, []);

  useIsomorphicLayoutEffect(() => {
    let lastUnscrolledWidth = -1;

    const syncNavOffset = () => {
      const heroEl = heroRef.current;
      const hdr = document.querySelector<HTMLElement>('header');
      if (!heroEl || !hdr) return;

      const isScrolled = window.scrollY > 80;
      const viewportW = window.innerWidth;
      const hasExistingOffset = Boolean(
        heroEl.style.getPropertyValue('--wheel-nav-offset')
      );

      // Keep --wheel-nav-offset anchored to the resting (unscrolled) navbar height
      // so scrolling down/resizing while the navbar is shrunk never makes the hero taller
      // and clips the bottom rim when returning to the top.
      if (isScrolled && hasExistingOffset && lastUnscrolledWidth === viewportW) {
        return;
      }

      const hdrH = Math.round(hdr.getBoundingClientRect().height);
      const navMarginBottom = parseFloat(window.getComputedStyle(hdr).marginBottom) || 56;
      const afterStyle = window.getComputedStyle(hdr, '::after');
      const afterHeight = parseFloat(afterStyle.height) || navMarginBottom;
      const afterTop = parseFloat(afterStyle.top);
      const dripBottomFromHeaderBottom = Number.isFinite(afterTop)
        ? Math.max(0, afterTop - hdrH + afterHeight)
        : afterHeight;
      const dripOverhang = Math.max(
        0,
        Math.round(dripBottomFromHeaderBottom - navMarginBottom)
      );

      heroEl.style.setProperty(
        '--wheel-nav-offset',
        `${Math.round(hdrH + navMarginBottom)}px`
      );
      heroEl.style.setProperty('--wheel-drip-overhang', `${dripOverhang}px`);
      if (!isScrolled) {
        lastUnscrolledWidth = viewportW;
      }
    };

    const syncLayout = () => {
      syncNavOffset();
      syncDesktopBottomRim();
      syncVisualsFromAngle(angleRef.current);
    };

    syncLayout();

    let wasScrolled = window.scrollY > 80;
    const handleScroll = () => {
      const nowScrolled = window.scrollY > 80;
      if (wasScrolled && !nowScrolled) {
        syncLayout();
      }
      wasScrolled = nowScrolled;
    };

    const hdrEl = document.querySelector<HTMLElement>('header');
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncLayout) : null;
    if (ro && visualWrapRef.current) {
      ro.observe(visualWrapRef.current);
    }
    if (ro && hdrEl) {
      ro.observe(hdrEl);
    }

    window.addEventListener('resize', syncLayout);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', syncLayout);
      window.removeEventListener('scroll', handleScroll);
      ro?.disconnect();
      stopLoop();
    };
  }, [syncDesktopBottomRim, syncVisualsFromAngle, stopLoop]);

  // Wait for fonts & first 3 eager images (up to 4s max) and wire wake triggers
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    let cancelled = false;
    let maxWaitTimer: number | null = null;

    const io = new IntersectionObserver(
      (entries) => {
        isOffscreenRef.current = !entries[entries.length - 1].isIntersecting;
        wake();
      },
      { threshold: 0 }
    );
    io.observe(heroEl);

    const handleVisibility = () => {
      isTabHiddenRef.current = document.hidden;
      wake();
    };
    const handlePageShow = () => {
      isTabHiddenRef.current = document.hidden;
      wake();
    };
    const reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleReducedChange = () => {
      wake();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pageshow', handlePageShow);
    reducedMql.addEventListener('change', handleReducedChange);

    const markReadyAndWake = () => {
      if (cancelled || isAssetsReadyRef.current) return;
      if (maxWaitTimer !== null) {
        window.clearTimeout(maxWaitTimer);
        maxWaitTimer = null;
      }
      isAssetsReadyRef.current = true;
      syncVisualsFromAngle(angleRef.current);
      wake();
    };

    maxWaitTimer = window.setTimeout(markReadyAndWake, ASSET_WAIT_MAX_MS);

    const startAfterReady = async () => {
      try {
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
        const eagerIndices = [0, 1, items.length - 1];
        await Promise.all(
          eagerIndices.map((idx) => {
            const img = cupSlotRefs.current[idx]?.querySelector('img');
            if (!img) return Promise.resolve();
            if (img.complete && img.naturalWidth > 0) {
              return typeof img.decode === 'function'
                ? img.decode().catch(() => {})
                : Promise.resolve();
            }
            return new Promise<void>((resolve) => {
              const finish = () => {
                if (typeof img.decode === 'function') {
                  img.decode().catch(() => {}).finally(resolve);
                } else {
                  resolve();
                }
              };
              img.addEventListener('load', finish, { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            });
          })
        );
      } finally {
        markReadyAndWake();
      }
    };

    startAfterReady();

    return () => {
      cancelled = true;
      io.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pageshow', handlePageShow);
      reducedMql.removeEventListener('change', handleReducedChange);
      if (maxWaitTimer !== null) window.clearTimeout(maxWaitTimer);
      removeDragListenersRef.current?.();
      removeDragListenersRef.current = null;
      stopLoop();
    };
  }, [items.length, syncVisualsFromAngle, wake, stopLoop]);

  const finishDrag = useCallback(
    (pointerId?: number, cancelSwipe = false) => {
      const ds = dragStateRef.current;
      if (ds && pointerId !== undefined && pointerId !== ds.pointerId) return;
      if (!ds && !isDraggingRef.current) return;

      dragStateRef.current = null;
      isDraggingRef.current = false;
      removeDragListenersRef.current?.();
      removeDragListenersRef.current = null;

      if (ds && stageRef.current) {
        try {
          if (stageRef.current.hasPointerCapture(ds.pointerId)) {
            stageRef.current.releasePointerCapture(ds.pointerId);
          }
        } catch {
          // Ignore release errors
        }
      }

      if (ds?.moved && !cancelSwipe) {
        const projectedAngle = angleRef.current + velocityRef.current * 0.14;
        const snappedStep = Math.round(projectedAngle / stepDeg);
        stepToTarget(snappedStep);
      } else {
        waitForNextTurn(RESUME_AFTER_USER_MS);
        ensureLoopRunning();
      }

      if (ds?.moved) {
        window.setTimeout(() => {
          dragSuppressClickRef.current = false;
        }, 60);
      } else {
        dragSuppressClickRef.current = false;
      }
    },
    [stepDeg, stepToTarget, waitForNextTurn, ensureLoopRunning]
  );

  // Drag / Swipe handlers along the turntable stage
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Ignore a second finger while already tracking a pointer
    if (dragStateRef.current !== null || isDraggingRef.current) return;

    stopLoop();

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

    const onWindowUp = (ev: PointerEvent) => finishDrag(ev.pointerId);
    const onWindowCancel = (ev: PointerEvent) => finishDrag(ev.pointerId);
    const onWindowBlur = () => finishDrag();
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowCancel);
    window.addEventListener('blur', onWindowBlur);
    removeDragListenersRef.current = () => {
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowCancel);
      window.removeEventListener('blur', onWindowBlur);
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
        finishDrag(e.pointerId, true);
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
    const pixelsPerStep = typeof window !== 'undefined' && window.innerWidth <= 600 ? 115 : 190;
    const nextAngle = ds.angleAtStart - (dx / pixelsPerStep) * stepDeg;
    velocityRef.current = -((e.clientX - ds.lastX) / pixelsPerStep) * (stepDeg / dt);
    ds.lastX = e.clientX;
    ds.lastTime = now;

    angleRef.current = nextAngle;
    syncVisualsFromAngle(nextAngle);
  };

  const handleWheelKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      stepToTarget(targetStepRef.current + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      stepToTarget(targetStepRef.current - 1);
    }
  };

  const handleCupClick = (idx: number) => {
    if (dragSuppressClickRef.current) return;

    const currentWrapped = ((targetStepRef.current % total) + total) % total;
    if (idx === currentWrapped) {
      waitForNextTurn(RESUME_AFTER_USER_MS);
      onSeeAllCategory(items[idx].category.slug);
      return;
    }

    const diffSteps = Math.round(
      wrapSignedDeg((idx - currentWrapped) * stepDeg) / stepDeg
    );
    stepToTarget(targetStepRef.current + diffSteps);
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
    >
      {/* Single stable H1 for SEO (auto-turns stay silent for screen readers) */}
      <h1 className={styles.srOnly}>
        51 Rainbow Ice Cream — 13 Handcrafted Collections, Surat&apos;s Own Since 1980
      </h1>

      <div
        ref={stageRef}
        className={styles.wheelStageShell}
        tabIndex={0}
        role="region"
        aria-roledescription="category turntable"
        aria-label="Browse 13 flavour collections with arrow keys, drag, or tapping treats"
        onKeyDown={handleWheelKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e.pointerId)}
        onPointerCancel={(e) => finishDrag(e.pointerId)}
        onLostPointerCapture={(e) => finishDrag(e.pointerId)}
      >
        <div ref={visualWrapRef} className={styles.wheelVisualWrap}>
          {/* 1A. Desktop / Landscape Wide Arch with layered mitered bottom rim (8px sand / 20px orange / 28px purple) */}
          <div className={styles.wheelDesktopArchWrap} aria-hidden="true">
            <svg
              viewBox="0 0 1440 920"
              className={styles.wheelArchSvg}
              preserveAspectRatio="xMidYMin meet"
            >
              <defs>
                <path
                  id="wheel-d-rim-arc"
                  d={`M ${D_CX - D_R_RIM_TEXT} ${D_CY} A ${D_R_RIM_TEXT} ${D_R_RIM_TEXT} 0 0 1 ${
                    D_CX + D_R_RIM_TEXT
                  } ${D_CY}`}
                />
                <path
                  id="wheel-d-orange-arc"
                  d={`M ${D_CX - D_R_ORANGE_TEXT} ${D_CY} A ${D_R_ORANGE_TEXT} ${D_R_ORANGE_TEXT} 0 0 1 ${
                    D_CX + D_R_ORANGE_TEXT
                  } ${D_CY}`}
                />
                <path
                  id="wheel-d-sand-arc"
                  d={`M ${D_CX - D_R_SAND_TEXT} ${D_CY} A ${D_R_SAND_TEXT} ${D_R_SAND_TEXT} 0 0 1 ${
                    D_CX + D_R_SAND_TEXT
                  } ${D_CY}`}
                />
                <clipPath id="wheel-d-upper-clip">
                  <rect x="0" y="0" width="1440" height="920" />
                </clipPath>
                <clipPath id="wheel-d-above-purple">
                  <rect ref={dAbovePurpleRectRef} x="0" y="0" width="1440" height="534" />
                </clipPath>
                <clipPath id="wheel-d-above-orange">
                  <rect ref={dAboveOrangeRectRef} x="0" y="0" width="1440" height="514" />
                </clipPath>
                <clipPath id="wheel-d-above-sand">
                  <rect ref={dAboveSandRectRef} x="0" y="0" width="1440" height="506" />
                </clipPath>
                <clipPath id="wheel-d-in-orange">
                  <rect
                    x={D_CX - D_R_ORANGE}
                    y={D_CY}
                    width={D_R_ORANGE * 2}
                    height="200"
                  />
                  <circle cx={D_CX} cy={D_CY} r={D_R_ORANGE} />
                </clipPath>
                <clipPath id="wheel-d-in-sand">
                  <rect
                    x={D_CX - D_R_SAND}
                    y={D_CY}
                    width={D_R_SAND * 2}
                    height="200"
                  />
                  <circle cx={D_CX} cy={D_CY} r={D_R_SAND} />
                </clipPath>
                {/* Shutter-matched 3D enamel lighting & bevel shadows for the rainbow arch */}
                <radialGradient id="wheel-d-sheen" cx="50%" cy="18%" r="72%">
                  <stop offset="0%" stopColor="rgb(255,252,238)" stopOpacity="0.22" />
                  <stop offset="48%" stopColor="rgb(255,252,238)" stopOpacity="0" />
                  <stop offset="100%" stopColor="rgb(17,17,17)" stopOpacity="0.22" />
                </radialGradient>
                <filter id="wheel-band-shadow" x="-10%" y="-10%" width="120%" height="125%">
                  <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="rgb(17,17,17)" floodOpacity="0.32" />
                </filter>
                <filter id="wheel-rim-shadow" x="-10%" y="-10%" width="120%" height="125%">
                  <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="rgb(17,17,17)" floodOpacity="0.36" />
                </filter>
                <filter id="wheel-text-shadow" x="-10%" y="-20%" width="120%" height="160%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="rgb(17,17,17)" floodOpacity="0.28" />
                </filter>
              </defs>

              <g clipPath="url(#wheel-d-upper-clip)">
                {/* Outer purple arch + edge-to-edge bottom purple band */}
                <rect x="0" y={D_CY} width="1440" height="200" fill="#6D5686" />
                <circle cx={D_CX} cy={D_CY} r={D_R_PURPLE} fill="#6D5686" />
                <circle cx={D_CX} cy={D_CY} r={D_R_PURPLE} fill="url(#wheel-d-sheen)" />
                <rect
                  ref={dBottomPurpleBarRef}
                  x="0"
                  y="534"
                  width="1440"
                  height="390"
                  fill="#6D5686"
                />

                {/* Orange arch + seamless mitered orange bottom bar */}
                <g clipPath="url(#wheel-d-above-purple)" filter="url(#wheel-band-shadow)">
                  <rect
                    x={D_CX - D_R_ORANGE}
                    y={D_CY}
                    width={D_R_ORANGE * 2}
                    height="200"
                    fill="#F1592B"
                  />
                  <circle cx={D_CX} cy={D_CY} r={D_R_ORANGE} fill="#F1592B" />
                  <circle cx={D_CX} cy={D_CY} r={D_R_ORANGE} fill="url(#wheel-d-sheen)" />
                  <rect
                    ref={dBottomOrangeBarRef}
                    x="0"
                    y="514"
                    width="1440"
                    height="22"
                    fill="#F1592B"
                    clipPath="url(#wheel-d-in-orange)"
                  />
                </g>

                {/* Sand arch + seamless mitered sand top rim */}
                <g clipPath="url(#wheel-d-above-orange)" filter="url(#wheel-rim-shadow)">
                  <rect
                    x={D_CX - D_R_SAND}
                    y={D_CY}
                    width={D_R_SAND * 2}
                    height="200"
                    fill="#F6E9D5"
                  />
                  <circle cx={D_CX} cy={D_CY} r={D_R_SAND} fill="#F6E9D5" />
                  <rect
                    ref={dBottomSandBarRef}
                    x="0"
                    y="506"
                    width="1440"
                    height="10"
                    fill="#F6E9D5"
                    clipPath="url(#wheel-d-in-sand)"
                  />
                </g>

                {/* Inner cream clipped cleanly flat along the top edge of the sand bottom rim */}
                <g clipPath="url(#wheel-d-above-sand)" filter="url(#wheel-rim-shadow)">
                  <rect
                    x={D_CX - D_R_CREAM}
                    y={D_CY}
                    width={D_R_CREAM * 2}
                    height="200"
                    fill="#FFFCEE"
                  />
                  <circle cx={D_CX} cy={D_CY} r={D_R_CREAM} fill="#FFFCEE" />
                </g>

                <g ref={dRimGroupRef} className={styles.svgRimDesktopOrigin}>
                  {RIM_PHRASES.map((phrase, idx) => (
                    <g
                      key={`d-rim-phrase-${idx}`}
                      ref={(el) => {
                        dRimPhraseRefs.current[idx] = el;
                      }}
                      transform={`rotate(${idx * 45} ${D_CX} ${D_CY})`}
                    >
                      <text
                        fill="#FFFCEE"
                        fontSize="18.5"
                        fontWeight="700"
                        letterSpacing="0.02em"
                        style={{
                          fontFamily:
                            'var(--font-recoleta-full), "Recoleta", Georgia, serif',
                        }}
                      >
                        <textPath
                          href="#wheel-d-rim-arc"
                          startOffset="50%"
                          textAnchor="middle"
                        >
                          {phrase}
                        </textPath>
                      </text>
                    </g>
                  ))}
                </g>

                {items.map((item, idx) => (
                  <g
                    key={`d-cat-name-${item.category.slug}`}
                    ref={(el) => {
                      dNameRefs.current[idx] = el;
                    }}
                    className={`${styles.svgDesktopArcOrigin} ${getSsrArcClass(
                      idx,
                      items.length,
                      true
                    )}`}
                  >
                    <text
                      fill="#FFFCEE"
                      fontSize={getDesktopOrangeSize(item.category.name)}
                      fontWeight="700"
                      fontStyle="italic"
                      filter="url(#wheel-text-shadow)"
                      style={{ fontFamily: 'var(--font-recoleta-full), "Recoleta", Georgia, serif' }}
                    >
                      <textPath
                        href="#wheel-d-orange-arc"
                        startOffset="50%"
                        textAnchor="middle"
                      >
                        {item.category.name}
                      </textPath>
                    </text>
                  </g>
                ))}

                {items.map((item, idx) => (
                  <g
                    key={`d-cat-count-${item.category.slug}`}
                    ref={(el) => {
                      dCountRefs.current[idx] = el;
                    }}
                    className={`${styles.svgDesktopArcOrigin} ${getSsrCountClass(idx)}`}
                  >
                    <text
                      fill="#6D5686"
                      fontSize="25"
                      fontWeight="700"
                      style={{ fontFamily: 'var(--font-recoleta-full), "Recoleta", Georgia, serif' }}
                    >
                      <textPath
                        href="#wheel-d-sand-arc"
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

          {/* 1B. Portrait Mobile / Tablet Full-Height U-Arch (20px below drip, legs aligned flat) */}
          <div className={styles.wheelPortraitArchWrap} aria-hidden="true">
            <svg
              viewBox="0 0 600 300"
              className={styles.wheelPortraitDomeSvg}
              preserveAspectRatio="xMidYMin meet"
            >
              <defs>
                <path
                  id="wheel-p-rim-arc"
                  d={`M ${P_CX - P_R_RIM_TEXT} ${P_CY} A ${P_R_RIM_TEXT} ${P_R_RIM_TEXT} 0 0 1 ${
                    P_CX + P_R_RIM_TEXT
                  } ${P_CY}`}
                />
                <path
                  id="wheel-p-orange-arc"
                  d={`M ${P_CX - P_R_ORANGE_TEXT} ${P_CY} A ${P_R_ORANGE_TEXT} ${P_R_ORANGE_TEXT} 0 0 1 ${
                    P_CX + P_R_ORANGE_TEXT
                  } ${P_CY}`}
                />
                <path
                  id="wheel-p-sand-arc"
                  d={`M ${P_CX - P_R_SAND_TEXT} ${P_CY} A ${P_R_SAND_TEXT} ${P_R_SAND_TEXT} 0 0 1 ${
                    P_CX + P_R_SAND_TEXT
                  } ${P_CY}`}
                />
                <clipPath id="wheel-p-upper-clip">
                  <rect x="0" y="0" width="600" height="300" />
                </clipPath>
                <radialGradient id="wheel-p-sheen" cx="50%" cy="18%" r="72%">
                  <stop offset="0%" stopColor="rgb(255,252,238)" stopOpacity="0.22" />
                  <stop offset="48%" stopColor="rgb(255,252,238)" stopOpacity="0" />
                  <stop offset="100%" stopColor="rgb(17,17,17)" stopOpacity="0.22" />
                </radialGradient>
                <filter id="wheel-p-band-shadow" x="-10%" y="-10%" width="120%" height="125%">
                  <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="rgb(17,17,17)" floodOpacity="0.32" />
                </filter>
                <filter id="wheel-p-rim-shadow" x="-10%" y="-10%" width="120%" height="125%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="rgb(17,17,17)" floodOpacity="0.34" />
                </filter>
                <filter id="wheel-p-text-shadow" x="-10%" y="-20%" width="120%" height="160%">
                  <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="rgb(17,17,17)" floodOpacity="0.28" />
                </filter>
              </defs>

              <g clipPath="url(#wheel-p-upper-clip)">
                <circle cx={P_CX} cy={P_CY} r={300} fill="#6D5686" />
                <circle cx={P_CX} cy={P_CY} r={300} fill="url(#wheel-p-sheen)" />
                <circle cx={P_CX} cy={P_CY} r={270} fill="#F1592B" filter="url(#wheel-p-band-shadow)" />
                <circle cx={P_CX} cy={P_CY} r={270} fill="url(#wheel-p-sheen)" />
                <circle cx={P_CX} cy={P_CY} r={206} fill="#F6E9D5" filter="url(#wheel-p-rim-shadow)" />
                <circle cx={P_CX} cy={P_CY} r={170} fill="#FFFCEE" filter="url(#wheel-p-rim-shadow)" />

                <g ref={pRimGroupRef} className={styles.svgPortraitArcOrigin}>
                  {RIM_PHRASES.map((phrase, idx) => (
                    <g
                      key={`p-rim-phrase-${idx}`}
                      ref={(el) => {
                        pRimPhraseRefs.current[idx] = el;
                      }}
                      transform={`rotate(${idx * 45} ${P_CX} ${P_CY})`}
                    >
                      <text
                        fill="#FFFCEE"
                        fontSize="13.5"
                        fontWeight="700"
                        letterSpacing="0.02em"
                        style={{
                          fontFamily:
                            'var(--font-recoleta-full), "Recoleta", Georgia, serif',
                        }}
                      >
                        <textPath
                          href="#wheel-p-rim-arc"
                          startOffset="50%"
                          textAnchor="middle"
                        >
                          {phrase}
                        </textPath>
                      </text>
                    </g>
                  ))}
                </g>

                {items.map((item, idx) => (
                  <g
                    key={`p-cat-name-${item.category.slug}`}
                    ref={(el) => {
                      pNameRefs.current[idx] = el;
                    }}
                    className={`${styles.svgPortraitArcOrigin} ${getSsrArcClass(
                      idx,
                      items.length,
                      false
                    )}`}
                  >
                    <text
                      fill="#FFFCEE"
                      fontSize={getPortraitOrangeSize(item.category.name)}
                      fontWeight="700"
                      fontStyle="italic"
                      filter="url(#wheel-p-text-shadow)"
                      style={{ fontFamily: 'var(--font-recoleta-full), "Recoleta", Georgia, serif' }}
                    >
                      <textPath
                        href="#wheel-p-orange-arc"
                        startOffset="50%"
                        textAnchor="middle"
                      >
                        {item.category.name}
                      </textPath>
                    </text>
                  </g>
                ))}

                {items.map((item, idx) => (
                  <g
                    key={`p-cat-count-${item.category.slug}`}
                    ref={(el) => {
                      pCountRefs.current[idx] = el;
                    }}
                    className={`${styles.svgPortraitArcOrigin} ${getSsrCountClass(idx)}`}
                  >
                    <text
                      fill="#6D5686"
                      fontSize="18"
                      fontWeight="700"
                      style={{ fontFamily: 'var(--font-recoleta-full), "Recoleta", Georgia, serif' }}
                    >
                      <textPath
                        href="#wheel-p-sand-arc"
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

            {/* Seamless unified concentric legs & 32px bottom rim (zero CSS-grid corner step) */}
            <div className={styles.wheelPortraitTunnel}>
              <div className={styles.pTunnelOrange} />
              <div className={styles.pTunnelSand} />
              <div className={styles.pTunnelCream} />
            </div>
          </div>

          {/* 1C. Decorative edge-to-edge scrolling motto along the bottom purple band */}
          <div className={styles.rimMarqueeOverlay} aria-hidden="true">
            <div ref={rimMarqueeInnerRef} className={styles.rimMarqueeInner}>
              <div ref={rimMarqueeTrackRef} className={styles.rimMarqueeTrack}>
                {Array.from({ length: BOTTOM_RIM_REPEAT_COUNT }).map((_, i) => (
                  <span key={`rim-a-${i}`} className={styles.rimMarqueePhrase}>
                    {BOTTOM_RIM_PHRASE}
                  </span>
                ))}
              </div>
              <div className={styles.rimMarqueeTrack}>
                {Array.from({ length: BOTTOM_RIM_REPEAT_COUNT }).map((_, i) => (
                  <span key={`rim-b-${i}`} className={styles.rimMarqueePhrase}>
                    {BOTTOM_RIM_PHRASE}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Upright Product Slots Moving Along Arc on Exact Bottom Baseline */}
          <div ref={cupsStageRef} className={styles.wheelCupsStage}>
            {items.map((item, idx) => {
              const isCenter = idx === activeIndex;
              const { src: imgSrc, dims } = wheelPicture(item);
              const shouldEagerLoad =
                idx < 3 ||
                idx === items.length - 1 ||
                idx === prevIdx ||
                idx === nextIdx ||
                idx === nextNextIdx;

              return (
                <div
                  key={`wheel-cup-slot-${item.category.slug}`}
                  ref={(el) => {
                    cupSlotRefs.current[idx] = el;
                  }}
                  className={`${styles.wheelCupSlot} ${getSsrSlotClass(idx, items.length)}`}
                  aria-hidden={isCenter ? undefined : true}
                >
                  <button
                    type="button"
                    onClick={() => handleCupClick(idx)}
                    tabIndex={isCenter || idx === prevIdx || idx === nextIdx ? 0 : -1}
                    aria-label={
                      isCenter
                        ? `Explore ${item.category.name} (${item.productCount} treats)`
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
                      priority={idx < 3 || idx === items.length - 1}
                      loading={shouldEagerLoad ? 'eager' : 'lazy'}
                      draggable={false}
                      className={styles.wheelCupImg}
                      sizes="(max-width: 600px) 220px, (max-width: 1024px) 340px, 500px"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hidden preload cache for upcoming step targets so transitions never flash blank */}
        <div className={styles.wheelPreloadCache} aria-hidden="true">
          {preloadItems.map((item) => {
            const { src, dims } = wheelPicture(item);
            return (
              <Image
                key={`wheel-preload-${item.category.slug}`}
                src={src}
                alt=""
                width={dims.w}
                height={dims.h}
                unoptimized
                priority
                loading="eager"
                sizes="500px"
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
