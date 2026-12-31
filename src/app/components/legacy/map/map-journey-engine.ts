/**
 * Scroll-driven map journey, ported from the kit's reference.html.
 *
 * The whole trip is one number, U: 3.5 is halfway from stop 3 to stop 4. Everything on screen is
 * worked out from it, so scrolling back plays the journey exactly in reverse.
 *
 * Two things differ from the reference on purpose:
 * - `inset` keeps the journey clear of the site header: it lowers the pins and, on wide screens, also limits the
 *   arcs and pictures. With an inset of 0 the maths is identical.
 * - Sizes are written only on resize. While scrolling, only transforms, opacity and SVG attributes change.
 */

type Point = [number, number];
type Arc = [Point, Point, Point];

interface Layout {
  name: "phone" | "tablet" | "wide";
  /** Height of the pin line, as a fraction of the map area. */
  pinY: number;
  /** Gap between two pins, as a fraction of the width. */
  gap: number;
  gapAbroad: number;
  /** Height of the arc, as a fraction of the gap. */
  rise: number;
  riseAbroad: number;
  /** Picture width as a fraction of the width, and its limit as a fraction of the height. */
  pic: number;
  picAbroad: number;
  picH: number;
  picTop: number;
  pin: number;
  /** Cart and plane width, and how far they lift over a pin. */
  ride: number;
  lift: number;
}

interface Frame {
  A: Point;
  B: Point;
  z: number;
  /** 1 when the trip runs left to right, -1 the other way. */
  s: number;
  rise: number;
}

interface StopParts {
  root: HTMLElement;
  card: HTMLElement;
  face: HTMLElement;
  image: HTMLImageElement;
}

interface Ride {
  el: HTMLElement;
  kind: "right" | "left" | "plane";
}

export const FIRST_FLIGHT = 8;
export const LAST_FLIGHT = 11;
/** Room a wide-screen arc leaves below the inset, so the cart and plane never slip under the site header. */
const HEADROOM = 130;
const BORDER = 7;
const DASH = 31;

const flies = (trip: number) => trip >= FIRST_FLIGHT && trip <= LAST_FLIGHT;

/** How much scrolling each trip takes, in screens. Flights are longer. */
export const tripLengths = (stops: number) =>
  Array.from({ length: stops - 1 }, (_, trip) => (flies(trip) ? 2.1 : 1.3));

const mercatorY = (lat: number) =>
  (-Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const cut = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
const soft = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Slower near a stop, quicker in between, never standing still. */
const pace = (v: number) => v - (0.5 * Math.sin(2 * Math.PI * v)) / (2 * Math.PI);
/** Blends two angles in degrees the short way round. */
const turn = (a: number, b: number, k: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * k;
/** The point at fraction v along an arc. */
const on = ([a, m, b]: Arc, v: number): Point => {
  const axis = (k: 0 | 1) => (1 - v) * (1 - v) * a[k] + 2 * v * (1 - v) * m[k] + v * v * b[k];
  return [axis(0), axis(1)];
};

const gridPath = (step: number, x0: number, x1: number, y0: number, y1: number) => {
  let d = "";
  for (let x = x0; x <= x1; x += step) d += `M${x} ${mercatorY(y0).toFixed(2)}V${mercatorY(y1).toFixed(2)}`;
  for (let y = y0; y <= y1; y += step) d += `M${x0} ${mercatorY(y).toFixed(2)}H${x1}`;
  return d;
};

export class MapJourney {
  private readonly stage: HTMLElement;
  private readonly land: SVGPathElement;
  private readonly grid5: SVGPathElement;
  private readonly grid1: SVGPathElement;
  private readonly routes: Record<"next" | "ahead" | "gone", SVGPathElement>;
  private readonly stops: StopParts[];
  private readonly stories: HTMLElement[];
  private readonly rides: Ride[];
  private readonly bar: HTMLElement;
  private readonly cue: HTMLElement;

  private readonly places: Point[];
  private readonly lengths: number[];
  private readonly total: number;

  private W = 0;
  private H = 0;
  private inset = 0;
  private L: Layout = this.layout();
  /** Picture size the circles are laid out at. Scrolling only scales them. */
  private base = 1;
  /** Position shown, and the unclamped position the page is scrolled to, both in screens. */
  private pos = 0;
  private scrolled = 0;
  private loaded = -1;

  private raf = 0;
  private last = 0;
  private observer?: ResizeObserver;
  private request?: AbortController;
  private readonly motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  constructor(
    private readonly section: HTMLElement,
    positions: readonly (readonly [lon: number, lat: number])[],
    private readonly landUrl: string,
  ) {
    const find = <T extends Element>(selector: string) => {
      const el = section.querySelector<T>(selector);
      if (!el) throw new Error(`Map journey: ${selector} is missing`);
      return el;
    };
    this.stage = find("[data-stage]");
    this.land = find("[data-land]");
    this.grid5 = find('[data-grid="5"]');
    this.grid1 = find('[data-grid="1"]');
    this.routes = {
      next: find('[data-route="next"]'),
      ahead: find('[data-route="ahead"]'),
      gone: find('[data-route="gone"]'),
    };
    this.bar = find("[data-bar]");
    this.cue = find("[data-cue]");
    this.stops = [...section.querySelectorAll<HTMLElement>("[data-stop]")].map((root) => ({
      root,
      card: root.querySelector<HTMLElement>("[data-part='card']")!,
      face: root.querySelector<HTMLElement>("[data-part='face']")!,
      image: root.querySelector<HTMLImageElement>("img")!,
    }));
    this.stories = [...section.querySelectorAll<HTMLElement>("[data-story]")];
    this.rides = [...section.querySelectorAll<HTMLElement>("[data-ride]")].map((el) => ({
      el,
      kind: el.dataset.ride as Ride["kind"],
    }));

    this.places = positions.map(([lon, lat]) => [lon, mercatorY(lat)]);
    this.lengths = tripLengths(positions.length);
    this.total = this.lengths.reduce((a, b) => a + b, 0);
  }

  start() {
    this.grid5.setAttribute("d", gridPath(5, -180, 180, -60, 80));
    this.grid1.setAttribute("d", gridPath(1, 35, 100, 5, 40));

    this.measure();
    this.scrolled = this.readScroll();
    this.pos = clamp(this.scrolled, 0, this.total);
    this.draw();

    window.addEventListener("scroll", this.onScroll, { passive: true });
    this.observer = new ResizeObserver(this.onResize);
    this.observer.observe(this.stage);

    // The journey already works without the land; it slides in underneath when it arrives.
    this.request = new AbortController();
    fetch(this.landUrl, { signal: this.request.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Map outline: ${response.status}`);
        return response.json() as Promise<{ d: string }>;
      })
      .then(({ d }) => this.land.setAttribute("d", d))
      .catch((error: Error) => {
        if (error.name !== "AbortError") console.error(error);
      });
  }

  stop() {
    this.request?.abort();
    this.observer?.disconnect();
    window.removeEventListener("scroll", this.onScroll);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly onScroll = () => {
    if (this.raf) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  };

  private readonly tick = (now: number) => {
    this.raf = 0;
    this.onResize();
    this.scrolled = this.readScroll();
    const want = clamp(this.scrolled, 0, this.total);
    const gap = want - this.pos;
    const dt = this.last ? Math.min(60, now - this.last) : 16;
    this.last = now;
    this.pos =
      this.motion.matches || Math.abs(gap) < 0.0004 ? want : this.pos + gap * (1 - Math.exp(-dt / 130));
    this.draw();
    if (this.pos !== want) this.raf = requestAnimationFrame(this.tick);
  };

  /** Re-measures the stage, and scrolls so that a resize or rotation stays at the same point of the trip. */
  private readonly onResize = () => {
    const { clientWidth, clientHeight } = this.stage;
    if (!clientWidth || (clientWidth === this.W && clientHeight === this.H)) return;
    const before = this.H;
    const position = this.scrolled;
    this.measure();
    if (before !== this.H && position > 0) {
      const inside = Math.min(position, this.total) * this.H;
      const past = Math.max(0, position - this.total) * before;
      const top = window.scrollY + this.section.getBoundingClientRect().top;
      window.scrollTo({ top: top + inside + past, behavior: "instant" });
    }
    this.draw();
  };

  private readScroll() {
    return -this.section.getBoundingClientRect().top / (this.H || 1);
  }

  /** Every size that differs between phone, upright tablet and wide screens lives here, or beside it in the CSS. */
  private layout(): Layout {
    if (this.W < 700) {
      return {
        name: "phone", pinY: 0.37, gap: 0.48, gapAbroad: 0.63, rise: 0.62, riseAbroad: 0.62,
        pic: 0.42, picAbroad: 0.35, picH: 0.21, picTop: 52, pin: 0.72, ride: 84, lift: 62,
      };
    }
    if (this.H > this.W * 1.05) {
      return {
        name: "tablet", pinY: 0.36, gap: 0.48, gapAbroad: 0.66, rise: 0.4, riseAbroad: 0.32,
        pic: 0.32, picAbroad: 0.26, picH: 0.29, picTop: 34, pin: 1.1, ride: 138, lift: 96,
      };
    }
    return {
      name: "wide", pinY: 0.405, gap: 0.46, gapAbroad: 0.73, rise: 0.3, riseAbroad: 0.23,
      pic: 0.19, picAbroad: 0.19, picH: 0.29, picTop: 34, pin: 1, ride: Math.min(132, this.H * 0.165), lift: 88,
    };
  }

  private measure() {
    this.W = this.stage.clientWidth;
    this.H = this.stage.clientHeight;
    this.inset = parseFloat(getComputedStyle(this.stage).getPropertyValue("--legacy-map-inset")) || 0;
    this.L = this.layout();
    this.base = Math.max(this.picture(0), this.picture(FIRST_FLIGHT));

    // The type sizes and label positions for each layout are in map-journey.css.
    const { stage, L } = this;
    stage.dataset.layout = L.name;
    stage.style.setProperty("--legacy-map-picture", `${this.base}px`);
    stage.style.setProperty("--legacy-map-picture-top", `${L.picTop}px`);
    stage.style.setProperty("--legacy-map-pin", String(L.pin));
    stage.style.setProperty("--legacy-map-ride", `${L.ride}px`);
  }

  /** Diameter of the picture circle on trip k. */
  private picture(k: number) {
    const { W, L } = this;
    const inset = L.name === "wide" ? this.inset * 2 : this.inset;
    return Math.min(W * (flies(k) ? L.picAbroad : L.pic), (this.H - inset) * L.picH);
  }

  /** How trip i sits on the screen when it starts: both ends and the zoom. */
  private frame(i: number): Frame {
    const { W, H, L, inset } = this;
    const a = this.places[i];
    const b = this.places[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const span = W * (flies(i) ? L.gapAbroad : L.gap);
    const z = span / Math.abs(dx);
    const y = inset + (H - inset) * L.pinY;
    const s = Math.sign(dx);
    const rise = span * (flies(i) ? L.riseAbroad : L.rise);
    const limit = inset && L.name === "wide" ? y - inset - HEADROOM : Infinity;
    return {
      A: [W / 2 - (s * span) / 2, y - (dy * z) / 2],
      B: [W / 2 + (s * span) / 2, y + (dy * z) / 2],
      z,
      s,
      rise: Math.min(rise, limit),
    };
  }

  /** Fetches pictures three stops ahead, so each is ready well before it grows in. */
  private loadPictures(upTo: number) {
    while (this.loaded < Math.min(upTo, this.stops.length - 1)) {
      const { image } = this.stops[++this.loaded];
      if (image.dataset.src) {
        image.src = image.dataset.src;
        delete image.dataset.src;
      }
    }
  }

  private draw() {
    if (!this.W) return;
    const { L } = this;
    const N = this.places.length;
    const last = N - 2;

    let i = 0;
    let u = clamp(this.pos, 0, this.total);
    while (i < last && u >= this.lengths[i]) u -= this.lengths[i++];
    const t = Math.min(1, u / this.lengths[i]);
    const U = i + t;
    const p = pace(t);
    this.loadPictures(i + 3);

    const frames: Frame[] = [];
    const frame = (k: number) => (frames[k] ??= this.frame(k));
    const f = frame(i);
    const g = i < last ? frame(i + 1) : null;

    // The map: still at first, then it glides while the cart is on its way. By arrival the next trip is in view.
    const c = g ? soft(cut(t, 0.3, 1)) : 0;
    const z = g ? Math.exp(mix(Math.log(f.z), Math.log(g.z), c)) : f.z;
    const origin = (k: 0 | 1) => {
      const place = mix(this.places[i][k], this.places[i + 1][k], p);
      const still = mix(f.A[k], f.B[k], p);
      return (g ? mix(still, g.A[k], c) : still) - place * z;
    };
    const O: Point = [origin(0), origin(1)];
    const at = (k: number): Point => [O[0] + this.places[k][0] * z, O[1] + this.places[k][1] * z];
    const world = `translate(${O[0].toFixed(2)} ${O[1].toFixed(2)}) scale(${z.toFixed(4)})`;
    if (this.land.getAttribute("transform") !== world) {
      for (const layer of [this.land, this.grid5, this.grid1]) layer.setAttribute("transform", world);
      this.grid1.style.opacity = String(cut(z, 16, 60));
      this.grid5.style.opacity = String(cut(z, 2.5, 22));
    }

    const arcs: Arc[] = [];
    const arc = (k: number): Arc => {
      if (!arcs[k]) {
        const a = at(k);
        const b = at(k + 1);
        const rise = frame(k).rise * Math.min(1, z / frame(k).z);
        arcs[k] = [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2 * rise], b];
      }
      return arcs[k];
    };

    this.drawRoute(this.routes.gone, arc(i), p * soft(cut(t, 0.45, 1)), p);
    this.drawRoute(this.routes.ahead, arc(i), p, 1);
    this.drawRoute(this.routes.next, g && arc(i + 1), 0, soft(cut(t, 0.62, 1)));

    // Stops: the one behind shrinks away before the one after next grows in, so there are never more than two.
    const diameter = g ? mix(this.picture(i), this.picture(i + 1), c) : this.picture(i);
    const cardScale = diameter / this.base;
    // Undoes the scaling for the border, which stays 7px at every picture size.
    const faceScale = ((diameter - 2 * BORDER) / diameter) * (this.base / (this.base - 2 * BORDER));
    const off = soft(cut(t, 0.36, 0.62));
    const come = soft(cut(t, 0.63, 0.96));
    const reach = soft(cut(t, 0.6, 1));
    this.stops.forEach(({ root, card, face }, k) => {
      let show = 0;
      if (k === i) show = g ? 1 - off : 1;
      else if (k === i + 1) show = 1;
      else if (k === i + 2 && g) show = come;
      if (show <= 0) {
        root.style.visibility = "hidden";
        return;
      }
      const [x, y] = at(k);
      const arrived = k === i ? 1 : k === i + 1 ? mix(0.84, 1, reach) : 0.84;
      const size = arrived * mix(0.35, 1, show);
      root.style.visibility = "visible";
      root.style.opacity = String(show);
      root.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${size.toFixed(4)})`;
      card.style.transform = `scale(${cardScale.toFixed(5)})`;
      face.style.transform = `scale(${faceScale.toFixed(5)})`;
    });

    // The ride follows the arcs, rounded off at every stop so it sweeps over the pin instead of bouncing off it.
    const raw = (v: number) => {
      const w = clamp(v, 0, N - 1);
      const k = Math.min(last, Math.floor(w));
      return on(arc(k), pace(w - k));
    };
    let X = 0;
    let Y = 0;
    let sum = 0;
    for (let n = -6; n <= 6; n++) {
      const weight = 7 - Math.abs(n);
      const point = raw(U + (n / 7) * 0.09);
      X += point[0] * weight;
      Y += point[1] * weight;
      sum += weight;
    }
    X /= sum;
    Y /= sum;
    const j = Math.round(U);
    const calm = 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(U - j) / 0.24));
    Y -= L.lift * calm;

    // Direction of travel, turned gradually across each stop.
    const head = (v: number) => {
      const k = clamp(Math.floor(v), 0, last);
      const a = on(arc(k), Math.max(0, pace(v - k) - 0.01));
      const b = on(arc(k), Math.min(1, pace(v - k) + 0.01));
      return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    };
    const side = (k: number) => frame(clamp(k, 0, last)).s;
    const lean = (angle: number, s: number) => (s > 0 ? angle : ((angle + 360) % 360) - 180);
    const R = 0.16;
    const near = j > 0 && j < N - 1 && Math.abs(U - j) < R;
    const across = near ? soft((U - j + R) / (2 * R)) : 0;
    const h0 = head(near ? j - R : U);
    const h1 = near ? head(j + R) : h0;
    const s0 = side(near ? j - 1 : i);
    const s1 = near ? side(j) : s0;
    const tilt = mix(lean(h0, s0), lean(h1, s1), across) * 0.42 * (1 - calm);

    // It keeps facing the way it came while it is at a stop, and turns round as it sets off again.
    const J = Math.floor(U);
    const settingOff = J > 0 && J < N - 1 && U - J < 0.2;
    const turned = settingOff ? soft((U - J) / 0.2) : 0;
    let facing = side(i);
    if (J === FIRST_FLIGHT) facing = side(FIRST_FLIGHT - 1);
    else if (J === LAST_FLIGHT + 1) facing = side(LAST_FLIGHT + 1);
    else if (settingOff) facing = mix(side(J - 1), side(J), turned);
    const angle = settingOff
      ? turn(head(J === FIRST_FLIGHT ? J + 0.2 : J - 1e-6), head(J + 0.2), turned)
      : head(U);

    // Cart into plane and back, just after the stop: one shrinks while the other grows, so something is always there.
    const grow = (a: number, b: number) => soft(cut(U, a, b));
    const plane = grow(8.03, 8.15) * (1 - grow(12.02, 12.14));
    const cart = 1 - grow(8.02, 8.14) * (1 - grow(12.03, 12.15));
    for (const { el, kind } of this.rides) {
      const fly = kind === "plane";
      const size = fly ? plane : cart;
      const way = kind === "right" ? facing : -facing;
      const flip = fly ? 1 : Math.sqrt(way * way * 0.84 + 0.16);
      const blend = fly ? 1 : soft(cut(way, -0.3, 0.3));
      if (size <= 0.001 || blend <= 0) {
        el.style.visibility = "hidden";
        continue;
      }
      const width = L.ride * (fly ? 1 : 0.94);
      const height = width * (fly ? 0.855 : 0.935);
      const pivot = fly ? 0.5 : 0.8;
      // The plane's nose is drawn pointing up and to the right, hence the 38 degrees.
      const rotation = fly ? angle + 38 : tilt;
      el.style.visibility = "visible";
      el.style.opacity = String(Math.min(1, blend * 2));
      el.style.transform =
        `translate(${(X - width / 2).toFixed(2)}px,${(Y - height * pivot).toFixed(2)}px) ` +
        `rotate(${rotation.toFixed(2)}deg) scale(${(size * flip).toFixed(4)},${size.toFixed(4)})`;
    }

    // Stories hand over just before arrival, drifting up as they change.
    const out = soft(cut(t, 0.6, 0.78));
    const into = soft(cut(t, 0.8, 0.99));
    this.stories.forEach((story, k) => {
      const shown = k === i ? 1 - out : k === i + 1 ? into : 0;
      story.style.visibility = shown > 0.002 ? "visible" : "hidden";
      story.style.opacity = String(shown);
      story.style.transform = `translateY(${(k === i ? -22 * out : 22 * (1 - into)).toFixed(1)}px)`;
    });

    this.bar.style.transform = `scaleX(${Math.min(1, this.pos / this.total)})`;
    this.cue.style.opacity = String(Math.max(0, 1 - this.pos * 3));
  }

  /** Draws the part of an arc between two fractions, keeping the dashes fixed to the arc itself. */
  private drawRoute(el: SVGPathElement, arc: Arc | null, from: number, to: number) {
    if (!arc || to - from < 0.002) {
      el.style.visibility = "hidden";
      return;
    }
    const [a, m, b] = arc;
    const middle = (k: 0 | 1) =>
      (1 - from) * (1 - to) * a[k] + (from + to - 2 * from * to) * m[k] + from * to * b[k];
    let length = 0;
    let previous = a;
    for (let n = 1; n <= 24; n++) {
      const point = on(arc, (from * n) / 24);
      length += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
      previous = point;
    }
    const text = (point: Point) => point.map((v) => v.toFixed(1)).join(" ");
    el.style.visibility = "visible";
    el.setAttribute("d", `M${text(on(arc, from))}Q${text([middle(0), middle(1)])} ${text(on(arc, to))}`);
    el.setAttribute("stroke-dashoffset", (length % DASH).toFixed(1));
  }
}
