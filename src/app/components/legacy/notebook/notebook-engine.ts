/**
 * Scroll-driven spiral notebook for /legacy.
 *
 * Everything on screen follows from one number, U: 3.5 is halfway from milestone 3 to milestone 4.
 * Scrolling back therefore plays the whole thing exactly in reverse.
 *
 * One wheel gesture, swipe or key press moves exactly one milestone. Before the first milestone and
 * after the last one the page scrolls normally.
 */

interface Layout {
  name: "phone" | "tablet" | "wide";
  /** Notebook height in px, and the height of its centre. */
  book: number;
  bookY: number;
  /** How far the notebook and the year sit from the middle, as a fraction of the width. */
  off: number;
  yearOff: number;
  yearSize: number;
  lineX: number;
  textWidth: number;
  textY: number;
  step: number;
  heading: number;
}

interface Page {
  root: HTMLElement;
  front: HTMLElement;
  shades: HTMLElement[];
  image: HTMLImageElement;
}

interface Item {
  root: HTMLElement;
  text: HTMLElement;
  fill: HTMLElement;
}

/** Screens of scrolling from one milestone to the next. */
export const SCREENS_PER_TURN = 1.25;
/** The notebook is drawn at this height and scaled to fit. */
const BOOK_HEIGHT = 450;

/** Time one milestone takes to change, in ms. */
const STEP_MS = 950;
/** Wheel events closer together than this belong to the same gesture, in ms. */
const GESTURE_GAP = 150;
/** How far a finger moves before a swipe counts, in px. */
const SWIPE = 24;
/** Scroll positions this close are the same, in screens. */
const NEAR = 0.02;

const clamp = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const soft = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** -1 puts the notebook on the left, 1 on the right. */
const side = (k: number) => (k % 2 ? 1 : -1);

export class NotebookEngine {
  private readonly stage: HTMLElement;
  private readonly book: HTMLElement;
  private readonly year: HTMLElement;
  private readonly yearText: HTMLElement;
  private readonly pages: Page[];
  private readonly items: Item[];
  private readonly last: number;

  private W = 0;
  private H = 0;
  private L!: Layout;
  /** Items fade out before they climb to this height. Zero on wide screens. */
  private lineTop = 0;

  /** Position shown, and the position the page is scrolled to, both in screens. */
  private pos = 0;
  private scrolled = 0;
  private shownYear = -1;
  private loaded = -1;

  private raf = 0;
  private then = 0;

  /** The move to another milestone that is playing now. Positions are in screens. */
  private step: { from: number; to: number; start: number; time: number } | null = null;
  private busyUntil = 0;
  private wheelTime = 0;
  private wheelSize = 0;
  /** True while the current wheel gesture has already been used for a step. */
  private wheelUsed = false;
  private touch: { x: number; y: number; mode: "undecided" | "ours" | "page"; used: boolean } | null = null;
  private settleTimer = 0;
  /** Direction of a swipe the browser scrolled by itself, so that it still counts as a step. */
  private lean = 0;
  private observer?: ResizeObserver;
  private readonly motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  constructor(
    private readonly section: HTMLElement,
    private readonly years: readonly string[],
  ) {
    const find = (name: string) => {
      const el = section.querySelector<HTMLElement>(`[data-notebook="${name}"]`);
      if (!el) throw new Error(`Notebook: ${name} is missing`);
      return el;
    };
    this.stage = find("stage");
    this.book = find("book");
    this.year = find("year");
    this.yearText = find("year-text");
    this.pages = [...section.querySelectorAll<HTMLElement>("[data-page]")].map((root) => ({
      root,
      front: root.querySelector<HTMLElement>("[data-front]")!,
      shades: [...root.querySelectorAll<HTMLElement>("[data-shade]")],
      image: root.querySelector<HTMLImageElement>("img")!,
    }));
    this.items = [...section.querySelectorAll<HTMLElement>("[data-item]")].map((root) => ({
      root,
      text: root.querySelector<HTMLElement>("[data-text]")!,
      fill: root.querySelector<HTMLElement>("[data-fill]")!,
    }));
    this.last = years.length - 1;
  }

  start() {
    this.measure();
    this.scrolled = this.readScroll();
    this.pos = this.target();
    this.draw();
    window.addEventListener("scroll", this.onScroll, { passive: true });
    window.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("keydown", this.onKey);
    this.section.addEventListener("touchstart", this.onTouchStart, { passive: true });
    this.section.addEventListener("touchmove", this.onTouchMove, { passive: false });
    this.section.addEventListener("touchend", this.onTouchEnd);
    this.section.addEventListener("touchcancel", this.onTouchEnd);
    this.motion.addEventListener("change", this.wake);
    this.observer = new ResizeObserver(this.onResize);
    this.observer.observe(this.stage);
  }

  stop() {
    this.observer?.disconnect();
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("keydown", this.onKey);
    this.section.removeEventListener("touchstart", this.onTouchStart);
    this.section.removeEventListener("touchmove", this.onTouchMove);
    this.section.removeEventListener("touchend", this.onTouchEnd);
    this.section.removeEventListener("touchcancel", this.onTouchEnd);
    window.clearTimeout(this.settleTimer);
    this.motion.removeEventListener("change", this.wake);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly onScroll = () => {
    this.wake();
    this.settleSoon();
  };

  /** After a scrollbar drag or a leftover glide, finish on the nearest milestone. */
  private settleSoon() {
    window.clearTimeout(this.settleTimer);
    this.settleTimer = window.setTimeout(() => {
      if (this.step || this.touch) return;
      const { lean } = this;
      this.lean = 0;
      const u = this.readScroll() / SCREENS_PER_TURN;
      if (u <= 0 || u >= this.last || Math.abs(u - Math.round(u)) < 0.01) return;
      this.goTo(lean > 0 ? Math.ceil(u) : lean < 0 ? Math.floor(u) : Math.round(u));
    }, 180);
  }

  /** The milestone one step away, or null where the page should scroll normally. */
  private next(direction: number): number | null {
    // The open side menu locks the page.
    if (document.documentElement.style.overflow === "hidden") return null;
    const u = this.readScroll() / SCREENS_PER_TURN;
    if (u < -NEAR || u > this.last + NEAR) return null;
    const k = direction > 0 ? Math.floor(u + NEAR) + 1 : Math.ceil(u - NEAR) - 1;
    return k < 0 || k > this.last ? null : k;
  }

  private goTo(k: number) {
    const to = k * SCREENS_PER_TURN;
    const now = performance.now();
    // A small correction takes less time than a whole step.
    const time = STEP_MS * mix(0.3, 1, clamp(Math.abs(to - this.pos), 0, SCREENS_PER_TURN));
    this.step = { from: this.pos, to, start: now, time };
    this.busyUntil = now + (this.motion.matches ? 250 : time);
    window.scrollTo({ top: this.sectionTop() + to * this.H, behavior: "instant" });
    this.wake();
  }

  private readonly onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const now = performance.now();
    const size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? this.H : 1);
    // A trackpad keeps sending shrinking events after the fingers lift. A new push grows again,
    // and a turning mouse wheel sends equal, large ones.
    const fresh =
      now - this.wheelTime > GESTURE_GAP ||
      size > this.wheelSize * 1.4 + 4 ||
      (size >= 50 && size === this.wheelSize);
    this.wheelTime = now;
    this.wheelSize = size;

    const direction = Math.sign(e.deltaY);
    const past = this.readScroll() - this.total();
    if (now < this.busyUntil || (this.wheelUsed && !fresh)) {
      e.preventDefault();
      return;
    }
    this.wheelUsed = false;
    // Coming back up from the footer always stops at the last milestone first.
    const returning = direction < 0 && past > NEAR && past * this.H <= size;
    const k = returning ? this.last : this.next(direction);
    if (k === null) return;
    e.preventDefault();
    this.wheelUsed = true;
    this.goTo(k);
  };

  private readonly onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest("a, button, input, select, textarea")) {
      if (e.key === " ") return;
    }
    const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
    const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
    if (!down && !up) return;
    const k = this.next(down ? 1 : -1);
    if (k === null) return;
    e.preventDefault();
    if (performance.now() >= this.busyUntil) this.goTo(k);
  };

  private readonly onTouchStart = (e: TouchEvent) => {
    const { clientX: x, clientY: y } = e.touches[0];
    this.touch = { x, y, mode: e.touches.length > 1 ? "page" : "undecided", used: false };
  };

  private readonly onTouchMove = (e: TouchEvent) => {
    const { touch } = this;
    if (!touch || touch.mode === "page") return;
    const dy = touch.y - e.touches[0].clientY;
    const dx = touch.x - e.touches[0].clientX;
    if (touch.mode === "undecided") {
      if (!dx && !dy) return;
      const busy = performance.now() < this.busyUntil;
      const ours = Math.abs(dy) >= Math.abs(dx) && (busy || this.next(Math.sign(dy)) !== null);
      touch.mode = ours && e.cancelable ? "ours" : "page";
      this.lean = ours && !e.cancelable ? Math.sign(dy) : 0;
      if (touch.mode === "page") return;
    }
    if (e.cancelable) e.preventDefault();
    if (touch.used || Math.abs(dy) < SWIPE || performance.now() < this.busyUntil) return;
    const k = this.next(Math.sign(dy));
    touch.used = true;
    if (k !== null) this.goTo(k);
  };

  private readonly onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length) return;
    this.touch = null;
    this.settleSoon();
  };

  private readonly wake = () => {
    if (this.raf) return;
    this.then = 0;
    this.raf = requestAnimationFrame(this.tick);
  };

  private readonly tick = (now: number) => {
    this.raf = 0;
    this.onResize();
    this.scrolled = this.readScroll();
    const target = this.target();
    const gap = target - this.pos;
    const dt = this.then ? Math.min(60, now - this.then) : 16;
    this.then = now;
    // Something else, such as the up-arrow, moved the page during a step.
    if (this.step && Math.abs(this.scrolled - this.step.to) > NEAR) this.step = null;
    if (this.step && !this.motion.matches) {
      const { from, to, start, time } = this.step;
      const k = clamp(now, start, start + time);
      this.pos = mix(from, to, mix(k, k * k * (3 - 2 * k), 0.6));
      if (k === 1) {
        this.pos = target;
        this.step = null;
      }
      this.draw();
      if (this.step || this.pos !== target) this.raf = requestAnimationFrame(this.tick);
      return;
    }
    this.step = null;
    this.pos =
      this.motion.matches || Math.abs(gap) < 0.0004 ? target : this.pos + gap * (1 - Math.exp(-dt / 130));
    this.draw();
    if (this.pos !== target) this.raf = requestAnimationFrame(this.tick);
  };

  /** Re-measures the stage, and scrolls so that a resize or rotation stays on the same milestone. */
  private readonly onResize = () => {
    const { clientWidth, clientHeight } = this.stage;
    if (!clientWidth || (clientWidth === this.W && clientHeight === this.H)) return;
    const before = this.H;
    const position = this.scrolled;
    this.measure();
    if (before !== this.H && position > 0) {
      this.step = null;
      const inside = Math.min(position, this.total()) * this.H;
      const past = Math.max(0, position - this.total()) * before;
      window.scrollTo({ top: this.sectionTop() + inside + past, behavior: "instant" });
    }
    this.draw();
  };

  private total() {
    return this.last * SCREENS_PER_TURN;
  }

  private target() {
    return Math.max(0, Math.min(this.total(), this.scrolled));
  }

  private sectionTop() {
    return window.scrollY + this.section.getBoundingClientRect().top;
  }

  private readScroll() {
    return -this.section.getBoundingClientRect().top / (this.H || 1);
  }

  /** Every size that differs between phone, upright tablet and wide screens. */
  private layout(inset: number): Layout {
    const { W } = this;
    // `inset` is what the site header takes from the top. The rest of the stage is shared out below it.
    const H = this.H - inset;
    const y = (fraction: number) => inset + H * fraction;
    if (W < 700) {
      return {
        name: "phone", book: Math.min(W * 0.59, H * 0.32), bookY: y(0.3), off: 0.215, yearOff: 0.265,
        yearSize: W * 0.145, lineX: 34, textWidth: W - 84, textY: y(0.71), step: H * 0.27, heading: 31,
      };
    }
    if (this.H > W * 1.05) {
      return {
        name: "tablet", book: Math.min(W * 0.5, H * 0.38), bookY: y(0.31), off: 0.225, yearOff: 0.24,
        yearSize: W * 0.17, lineX: W * 0.14, textWidth: W * 0.66, textY: y(0.735), step: H * 0.24, heading: 50,
      };
    }
    return {
      name: "wide", book: Math.min(W * 0.355, H * 0.62), bookY: y(0.51), off: 0.31, yearOff: 0.315,
      yearSize: Math.min(W * 0.128, H * 0.24), lineX: W * 0.385, textWidth: W * 0.225, textY: y(0.5),
      step: H * 0.46, heading: Math.max(26, Math.min(42, W * 0.029)),
    };
  }

  private measure() {
    this.W = this.stage.clientWidth;
    this.H = this.stage.clientHeight;
    const inset = parseFloat(getComputedStyle(this.stage).getPropertyValue("--legacy-notebook-inset")) || 0;
    const L = (this.L = this.layout(inset));
    const bookBottom = L.bookY + L.book / 2;
    this.lineTop = L.name === "wide" ? 0 : bookBottom + 30;

    this.stage.dataset.layout = L.name;
    const px = (name: string, value: number) =>
      this.stage.style.setProperty(`--legacy-notebook-${name}`, `${value.toFixed(2)}px`);
    px("year-size", L.yearSize);
    px("line-x", L.lineX);
    px("line-top", this.lineTop);
    px("text-width", L.textWidth);
    px("text-y", L.textY);
    px("heading", L.heading);
  }

  /** Fetches each picture two pages before it is revealed. */
  private loadPictures(upTo: number) {
    while (this.loaded < Math.min(upTo, this.last)) {
      const { image } = this.pages[++this.loaded];
      if (image.dataset.src) {
        image.src = image.dataset.src;
        delete image.dataset.src;
      }
    }
  }

  private draw() {
    if (!this.W) return;
    const { W, H, L, last } = this;
    const still = this.motion.matches;
    const U = Math.min(last, this.pos / SCREENS_PER_TURN);
    const i = Math.min(last - 1, Math.floor(U));
    const t = U - i;
    const m = soft(clamp(t, 0.08, 0.92));
    const x = mix(side(i), side(i + 1), m);
    const swing = Math.sin(Math.PI * m);
    this.loadPictures(i + 3);

    // The notebook slides across, lifting slightly on the way.
    const bookX = W * (0.5 + x * L.off);
    const bookY = L.bookY - swing * H * 0.012;
    const scale = (L.book / BOOK_HEIGHT) * (1 + swing * 0.05);
    this.book.style.transform =
      `translate(${bookX.toFixed(2)}px,${bookY.toFixed(2)}px) perspective(1900px) ` +
      `rotateY(${(x * -9).toFixed(3)}deg) rotateZ(${(x * 2.6).toFixed(3)}deg) scale(${scale.toFixed(5)})`;

    // Page i turns right round the rings and ends up behind the cover. Page i + 1 waits underneath.
    const angle = still ? 0 : -360 * m;
    const turnShade = 0.34 * Math.abs(Math.sin((angle * Math.PI) / 180));
    const underShade = still ? 0 : 0.3 * (1 - clamp(m, 0.1, 0.5));
    this.pages.forEach(({ root, front, shades }, k) => {
      if (k !== i && k !== i + 1) {
        root.style.visibility = "hidden";
        return;
      }
      const turning = k === i;
      const depth = !turning ? 1 : still ? 4 : mix(4, -12, soft(clamp(m, 0.35, 0.65)));
      root.style.visibility = "visible";
      root.style.transform = `translateZ(${depth.toFixed(3)}px) rotateY(${(turning ? angle : 0).toFixed(3)}deg)`;
      // With reduced motion the top page simply fades to the one below.
      front.style.opacity = String(turning && still ? 1 - m : 1);
      for (const shade of shades) shade.style.opacity = (turning ? turnShade : underShade).toFixed(4);
    });

    // The big year crosses the other way, and changes while it is invisible.
    const shown = m < 0.5 ? i : i + 1;
    if (shown !== this.shownYear) {
      this.shownYear = shown;
      const range = this.years[shown].split("–");
      this.yearText.textContent = range.join("–\n");
      this.yearText.dataset.lines = String(range.length);
    }
    this.year.style.transform = `translate(${(W * (0.5 - x * L.yearOff)).toFixed(2)}px,${L.bookY.toFixed(2)}px)`;
    this.year.style.opacity = soft(clamp(Math.abs(x), 0.3, 0.97)).toFixed(4);

    // The timeline rolls all the time, slower near each milestone.
    const P = i + t - (0.62 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);
    this.items.forEach(({ root, text, fill }, k) => {
      const y = L.textY + (k - P) * L.step;
      const distance = Math.abs(k - P);
      // An item is gone before it reaches the notebook above it or, on wide screens, the site header.
      const [gone, full] = this.lineTop ? [0.62, 0.08] : [0.95, 0.6];
      const room = soft(clamp(y, L.textY - L.step * gone, L.textY - L.step * full));
      // Only the current milestone is written out once the notebook rests.
      const near = 1 - soft(clamp(distance, 0.1, 0.75));
      root.style.transform = `translate(${L.lineX.toFixed(2)}px,${y.toFixed(2)}px)`;
      root.style.opacity = room.toFixed(4);
      text.style.opacity = near.toFixed(4);
      fill.style.opacity = clamp(P - k, -0.12, -0.02).toFixed(4);
    });
  }
}
