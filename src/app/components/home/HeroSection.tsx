'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef } from 'react';
import styles from './HeroSection.module.css';

type Dessert = {
  name: string;
  /** File prefix in /public/home/hero/parlour: {id}-empty, {id}-full, {id}-heap, {id}-label (.webp, all the same size) */
  id: string;
  /** Picture width divided by height */
  ratio: number;
  /** How far down the picture the filling stops, 0 to 1 */
  fillTop: number;
  /** Colours of the poured liquid, first drop to last, taken from the dessert photo */
  pour: string[];
  /** Small piece that falls in with the liquid */
  bit: string;
  /** Where the label sits on the picture: left, top, right, bottom, 0 to 1 */
  label: [number, number, number, number];
  /** Bottles need a thinner stream */
  narrow?: boolean;
};

const DESSERTS: Dessert[] = [
  { name: 'Red Rose Falooda', id: 'rose', label: [0.1330, 0.3719, 0.8789, 0.8243], ratio: 421 / 683, fillTop: 0.215, pour: ['#a80f3c', '#e0325f', '#ee9db4', '#f7e6e4'], bit: '/home/hero/rose.webp' },
  { name: 'Chocolate Chips Coco', id: 'choco', label: [0.1848, 0.4143, 0.8060, 0.7906], ratio: 433 / 683, fillTop: 0.185, pour: ['#a8716a', '#bd8980'], bit: '/home/hero/choco.webp' },
  { name: 'Badam Shake', id: 'badam', label: [0.1476, 0.3944, 0.8499, 0.7830], ratio: 393 / 682, fillTop: 0.125, pour: ['#dcc58c', '#ead9a6'], bit: '/home/hero/almonds.webp' },
  { name: 'Mango Smoothie', id: 'mango', label: [0.1478, 0.4971, 0.9043, 0.6957], ratio: 230 / 690, fillTop: 0.062, pour: ['#f0c22c', '#f9d84a'], bit: '/home/hero/mango.webp', narrow: true },
];

/** Seconds after a glass stops under the machine. `move` is the length of the ride to the next stop. */
const TIME = { pour: 0.3, full: 2.5, heap: 2.6, land: 2.98, label: 3.2, stuck: 4.3, hold: 5.8, move: 1.15 };
const PARTS = ['empty', 'full', 'heap', 'label'];
const SLOTS = 7;
const BITS = 6;
const SHELF_RATIO = 1240 / 669;
const TICK = 44; // px between the marks on the belt

/** Persists for the current page load only: resets to false on full page reload. */
let shutterOpenedThisLoad = false;

/** The shutter belongs to the first page of a visit, so it is skipped when the visit began on another page. */
function visitBeganElsewhere() {
  const [entry] = performance.getEntriesByType('navigation');
  return !!entry && new URL(entry.name, window.location.href).pathname !== '/';
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
const mod = (n: number, m: number) => ((n % m) + m) % m;
const dessertAt = (n: number) => DESSERTS[mod(n, DESSERTS.length)];

function mix(colours: string[], f: number) {
  const i = Math.min(colours.length - 2, Math.floor(f * (colours.length - 1)));
  const g = f * (colours.length - 1) - i;
  const rgb = (hex: string) => [1, 3, 5].map((j) => parseInt(hex.slice(j, j + 2), 16));
  const a = rgb(colours[i]);
  const b = rgb(colours[i + 1]);
  return `rgb(${a.map((x, j) => Math.round(x + (b[j] - x) * g)).join(',')})`;
}

type Controls = { go: (slot: number) => void; setRunning: (on: boolean) => void; open: () => void };

/** A one-colour copy of the label, used for its shine and shadow. */
const tints = new Map<string, HTMLCanvasElement>();
function tinted(img: HTMLImageElement, colour: string) {
  const key = img.src + colour;
  let copy = tints.get(key);
  if (!copy) {
    copy = document.createElement('canvas');
    copy.width = img.naturalWidth;
    copy.height = img.naturalHeight;
    const c = copy.getContext('2d')!;
    c.drawImage(img, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = colour;
    c.fillRect(0, 0, copy.width, copy.height);
    tints.set(key, copy);
  }
  return copy;
}

/** Sticks the label on: the left edge touches first, then it is smoothed down to the right. `s` is seconds under the machine. */
function stickLabel(canvas: HTMLCanvasElement, img: HTMLImageElement, d: Dessert, s: number) {
  const f = clamp((s - TIME.label) / (TIME.stuck - TIME.label));
  const active = f > 0 && f < 1 && img.complete && img.naturalWidth > 0;
  img.style.opacity = f >= 1 ? '1' : '0';
  canvas.style.display = active ? '' : 'none';
  if (!active) return;

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const c = canvas.getContext('2d')!;
  const unit = h / 683;
  const x0 = Math.round(d.label[0] * w);
  const y0 = Math.round(d.label[1] * h);
  const x1 = Math.round(d.label[2] * w);
  const boxH = Math.round(d.label[3] * h) - y0;
  const middle = y0 + boxH / 2;
  const step = 3 * unit;
  const dark = tinted(img, '#111111');
  const light = tinted(img, '#fffcee');
  const arrive = clamp(f / 0.2);
  const press = clamp((f - 0.14) / 0.86);
  const front = x0 + (x1 - x0 + 4 * unit) * press * press * (3 - 2 * press); // everything left of this is stuck
  const near = (1 - arrive) ** 2 * 70 * unit;
  const curl = 95 * unit;
  const maxAngle = 1.05;

  const at = (x: number) => {
    const past = Math.max(0, x - front);
    const angle = Math.min(past / curl, maxAngle);
    const flat = Math.max(0, past - curl * maxAngle);
    return {
      x: Math.min(x, front) + curl * Math.sin(angle) + flat * Math.cos(maxAngle),
      lift: (curl * (1 - Math.cos(angle)) + flat * Math.sin(maxAngle) + near) / unit,
      angle,
    };
  };
  // Whole pixels, so strips never overlap or leave seams
  const strip = (src: CanvasImageSource, x: number, from: number, to: number, scale: number, dx: number, dy: number, alpha: number) => {
    const left = Math.round(from + dx);
    const width = Math.round(to + dx) - left;
    if (width <= 0 || alpha <= 0.004) return;
    c.globalAlpha = alpha;
    c.drawImage(src, x, y0, step, boxH, left, middle - (boxH * scale) / 2 + dy, width, boxH * scale);
  };

  c.clearRect(0, 0, w, h);
  for (let x = x0; x < x1; x += step) {
    const a = at(x);
    const b = at(x + step);
    if (a.lift <= 0.5) continue;
    [0.5, 0.8, 1.1].forEach((k) => strip(dark, x, a.x, b.x, 1 + a.lift / 1500, -a.lift * 0.16 * k * unit, (a.lift * 0.22 * k + 2) * unit, 0.1 * arrive));
  }
  for (let x = x0; x < x1; x += step) {
    const a = at(x);
    const b = at(x + step);
    const scale = 1 + a.lift / 1000;
    strip(img, x, a.x, b.x, scale, 0, 0, arrive);
    strip(light, x, a.x, b.x, scale, 0, 0, arrive * 0.42 * Math.exp(-(((a.angle - 0.42) / 0.2) ** 2)));
    strip(dark, x, a.x, b.x, scale, 0, 0, arrive * 0.16 * clamp((a.angle - 0.7) / 0.35));
  }
  c.globalAlpha = 1;
}

/** Runs the counter. It writes straight to the DOM, so React does not re-render on every frame. */
function startParlour(track: HTMLElement, root: HTMLElement, calm: boolean): Controls & { stop: () => void } {
  const find = <T extends Element>(name: string) => root.querySelector<T>(`[data-part="${name}"]`)!;
  const sign = find<HTMLElement>('sign');
  const bar = find<HTMLElement>('bar');
  const beam = find<HTMLElement>('beam');
  const belt = find<HTMLElement>('belt');
  const door = find<HTMLElement>('door');
  const frameParts = find<HTMLElement>('frame');
  const stream = find<SVGPathElement>('stream');
  const bits = [...root.querySelectorAll<SVGImageElement>('[data-part="bit"]')];
  const shelves = [...root.querySelectorAll<HTMLElement>('[data-part="shelf"]')];
  const slots = [...root.querySelectorAll<HTMLButtonElement>('[data-part="glass"]')];

  let width = 0;
  let geo = { u: 1, nozzle: 0, base: 0, big: 0, gap: 0 };
  let pos = 0; // which glass is under the machine; fractions mean it is moving
  let from = 0;
  let to = 0;
  let travel = 1;
  let t = calm ? TIME.stuck : 0;
  let running = !calm;
  let open = false;
  let visible = true;
  let started = false;
  let last = 0;
  let frame = 0;
  let signText = '';
  const slotGlass: number[] = Array(SLOTS).fill(NaN);
  const done = new Set<number>([-1, -2, -3]);
  if (calm) done.add(0);

  const offsetX = (o: number) => {
    const a = Math.abs(o);
    return Math.sign(o) * (a <= 1 ? 1.15 * a : 1.15 + 0.92 * (a - 1)) * geo.gap;
  };

  function layout() {
    const w = root.clientWidth;
    const h = root.clientHeight;
    const tall = w <= h;
    const small = w <= 860;
    const handheld = tall && w <= 1024; // glasses stand further apart here, so that they do not touch
    const counter = Math.min(150, Math.max(96, h * 0.16));
    const awning = small ? 60 : 84;
    const u = Math.min(1.25, (w - 28) / 440, Math.max(0.62, (h - counter) / 600));
    const top = awning + 22 * u;
    const nozzle = top + 158 * u;
    const base = h - counter + 13;
    const big = Math.min(base - nozzle - 30 * u, w * 0.86);
    width = w;
    geo = { u, nozzle, base, big, gap: handheld ? Math.max(w * 0.44, big * 0.53) : tall ? Math.max(w * 0.37, big * 0.44) : Math.min(w * 0.205, 390) };
    root.style.setProperty('--counter', `${counter}px`);
    root.style.setProperty('--machine-top', `${top}px`);
    root.style.setProperty('--u', String(u));
    beam.style.top = `${nozzle - 34 * u}px`;
    beam.style.height = `${base - nozzle + 30 * u}px`;
    beam.style.width = `${big * 1.25}px`;

    // Shelves fill the wall between the awning and the glasses. There is no room for them on upright screens.
    const side = (w - 440 * u) / 2;
    const free = base - 0.76 * big - awning - 26 * u;
    const shelfW = Math.min(side * 1.02, (free / 0.68) * SHELF_RATIO, 640);
    const shelfH = shelfW / SHELF_RATIO;
    shelves.forEach((shelf, i) => {
      shelf.style.display = !tall && shelfW > 170 ? 'block' : 'none';
      shelf.style.width = `${shelfW}px`;
      shelf.style.top = `${awning + (free - 0.68 * shelfH) / 2 - 0.12 * shelfH}px`;
      shelf.style[i ? 'right' : 'left'] = `${(side - shelfW) / 2}px`;
    });
  }

  /** Shows one glass at time s and returns its squash (1 = normal). */
  function dress(el: HTMLElement, d: Dessert, s: number) {
    const [empty, full, heap, label, canvas] = [...el.children] as HTMLElement[];
    const level = clamp((s - TIME.pour - 0.2) / (TIME.full - TIME.pour - 0.2));
    const landed = s >= TIME.land;
    empty.style.opacity = landed ? '0' : '1';
    if (landed) full.style.clipPath = 'none';
    else if (!level) full.style.clipPath = 'inset(100% 0 0)';
    else {
      const y = 100 - level * (100 - d.fillTop * 100);
      const wave = Array.from({ length: 13 }, (_, i) => `${(i * 100) / 12}% ${(y + Math.sin(i * 1.3 + s * 13) * 0.9).toFixed(2)}%`);
      full.style.clipPath = `polygon(0 101%,${wave.join(',')},100% 101%)`;
    }
    const drop = clamp((s - TIME.heap) / (TIME.land - TIME.heap));
    heap.style.opacity = s >= TIME.heap && !landed ? '1' : '0';
    heap.style.transform = `translateY(${-(1 - drop * drop) * 14}%)`;
    stickLabel(canvas as HTMLCanvasElement, label as HTMLImageElement, d, s);
    const bounce = (x: number) => (x > 0 && x < 0.5 ? Math.exp(-7 * x) * Math.sin(x * 26) : 0);
    return 1 - 0.1 * bounce(s - TIME.land);
  }

  function setSign(text: string) {
    if (text === signText) return;
    signText = text;
    sign.textContent = text;
    sign.style.fontSize = '38px';
    if (sign.offsetWidth > 398) sign.style.fontSize = `${(38 * 398) / sign.offsetWidth}px`;
    if (!calm) sign.animate([{ transform: 'translateY(50px)' }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  }

  function draw(speed = 0) {
    const moving = travel < 1;
    const { u, nozzle, base, big, gap } = geo;
    const first = Math.ceil(pos - 3);

    slots.forEach((el, j) => {
      const n = first + mod(j - first, SLOTS);
      const d = dessertAt(n);
      if (slotGlass[j] !== n) {
        slotGlass[j] = n;
        el.setAttribute('aria-label', d.name);
        PARTS.forEach((part, i) => el.children[i].setAttribute('src', `/home/hero/parlour/${d.id}-${part}.webp`));
      }
      const o = pos - n;
      const here = !moving && n === to;
      const squash = dress(el, d, here ? t : done.has(n) ? 9 : 0);
      const scale = 0.76 + 0.24 * (1 - clamp(Math.abs(o))) ** 1.2;
      const w = big * d.ratio;
      el.style.width = `${w}px`;
      el.style.height = `${big}px`;
      el.style.transform = `translate(${width / 2 + offsetX(o) - w / 2}px,${base - big}px) rotate(${(-speed * 3.2).toFixed(2)}deg) scale(${scale * (2 - squash)},${scale * squash})`;
      el.style.zIndex = here ? '4' : '3';
      el.style.visibility = Math.abs(o) > 3.2 ? 'hidden' : 'visible';
      el.tabIndex = Math.abs(o) < 1.6 ? 0 : -1;
    });
    belt.style.backgroundPositionX = `${(1.15 * gap * pos) % TICK}px`;

    const d = dessertAt(to);
    const level = clamp((t - TIME.pour - 0.2) / (TIME.full - TIME.pour - 0.2));
    const pouring = !moving && !done.has(to) && t > TIME.pour && t < TIME.full + 0.12;
    root.toggleAttribute('data-pouring', pouring && running);
    if (pouring) {
      const surface = base - big * (1 - d.fillTop) * level;
      const y0 = nozzle + (surface - nozzle) * clamp((t - TIME.full + 0.08) / 0.2);
      const y1 = nozzle + (surface - nozzle) * clamp((t - TIME.pour) / 0.2) + 4;
      const half = big * (d.narrow ? 0.028 : 0.042);
      let left = '';
      let right = '';
      for (let i = 0; i <= 36; i++) {
        const y = y0 + ((y1 - y0) * i) / 36;
        const sway = Math.sin(y * 0.05 - t * 19) * 2.4 * u;
        const f = half * (1 + 0.16 * Math.sin(y * 0.09 - t * 26));
        left += `${i ? 'L' : 'M'}${width / 2 - f + sway} ${y}`;
        right = `L${width / 2 + f + sway} ${y}${right}`;
      }
      stream.setAttribute('d', `${left}${right}Z`);
      stream.setAttribute('fill', mix(d.pour, level));
      const size = big * (d.narrow ? 0.075 : 0.105);
      bits.forEach((bit, i) => {
        const a = (t - TIME.pour - 0.25 - i * 0.32) / 0.3;
        const falling = a > 0 && a < 1;
        bit.style.display = falling ? '' : 'none';
        if (!falling) return;
        const x = width / 2 + ((i % 2) * 2 - 1) * big * (d.narrow ? 0.02 : 0.055);
        const y = nozzle + (surface - nozzle) * a * a;
        const attrs = { href: d.bit, x: x - size / 2, y: y - size / 2, width: size, height: size, transform: `rotate(${a * 200 + i * 70} ${x} ${y})` };
        Object.entries(attrs).forEach(([k, v]) => bit.setAttribute(k, String(v)));
      });
    } else {
      stream.setAttribute('d', '');
      bits.forEach((bit) => { bit.style.display = 'none'; });
    }

    bar.style.transform = `scaleX(${pouring && t < TIME.full ? level : 0})`;
    if (moving) {
      if (travel > 0.5) setSign('Next glass…');
    } else if (done.has(to) || t >= TIME.stuck) setSign(d.name);
    else if (t > TIME.pour || !signText) setSign('Pouring…');
    beam.style.opacity = moving ? '0.1' : '0.2';
  }

  function goTo(n: number) {
    if (n === to) return;
    done.add(to);
    for (let i = Math.round(pos); i < n; i++) done.add(i);
    from = pos;
    to = n;
    travel = 0;
    t = 0;
    if (calm) {
      pos = n;
      travel = 1;
      done.add(n);
      draw();
    }
  }

  function loop(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    frame = requestAnimationFrame(loop);
    if (!visible) return;
    if (travel < 1) {
      const before = pos;
      travel = Math.min(1, travel + dt / (TIME.move * (1 + 0.25 * (Math.abs(to - from) - 1))));
      pos = from + (to - from) * ease(travel);
      if (travel === 1) {
        pos = to;
        t = 0;
      }
      draw(dt ? clamp(Math.abs(pos - before) / dt / 2.6) * Math.sign(pos - before) : 0);
      return;
    }
    if (!running || !open) return;
    t += dt;
    if (!started) {
      if (t < 0.35) return;
      started = true;
      t = 0;
    }
    if (t >= TIME.stuck + 0.5) done.add(to);
    if (t >= TIME.hold) goTo(to + 1);
    else draw();
  }

  /** The shutter follows the scroll once per page load, then holds open for ~2 more scrolls. */
  const travelPx = () => track.offsetHeight - root.offsetHeight;
  const shutterOpenPx = () => Math.min(travelPx(), root.offsetHeight * 0.44);
  function roll() {
    if (shutterOpenedThisLoad) {
      door.style.transform = 'translateY(-108%)';
      door.style.display = 'none';
      frameParts.style.setProperty('--away', '1');
      frameParts.style.display = 'none';
      open = true;
      door.inert = true;
      return;
    }
    const f = clamp(-track.getBoundingClientRect().top / Math.max(1, shutterOpenPx()));
    door.style.transform = `translateY(${-108 * f}%)`;
    frameParts.style.setProperty('--away', String(clamp((f - 0.8) / 0.2)));
    open = f > 0.8;
    door.inert = open;
    if (f >= 0.98) {
      shutterOpenedThisLoad = true;
      door.style.display = 'none';
      frameParts.style.display = 'none';
    }
  }

  DESSERTS.forEach((d) => PARTS.forEach((part) => { new Image().src = `/home/hero/parlour/${d.id}-${part}.webp`; }));
  const resize = new ResizeObserver(() => { layout(); draw(); roll(); });
  resize.observe(root);
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  seen.observe(root);
  layout();
  draw();
  roll();
  window.addEventListener('scroll', roll, { passive: true });
  document.fonts.ready.then(() => { signText = ''; draw(); });
  frame = requestAnimationFrame(loop);

  return {
    go: (slot) => goTo(slotGlass[slot]),
    setRunning: (on) => {
      running = on;
      if (!on) root.removeAttribute('data-pouring');
    },
    open: () => window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top + shutterOpenPx(), behavior: calm ? 'auto' : 'smooth' }),
    stop: () => {
      window.removeEventListener('scroll', roll);
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
    },
  };
}

export default function HeroSection() {
  const trackRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const controls = useRef<Controls | null>(null);

  // Before the first paint, so that the shutter never flashes on the way back to the homepage.
  useLayoutEffect(() => {
    if (visitBeganElsewhere()) shutterOpenedThisLoad = true;
    if (shutterOpenedThisLoad) trackRef.current?.classList.add(styles.trackOpened);
  }, []);

  // Leaving for another page counts as opened. The path is checked because React's development mode
  // also runs this once while the homepage is still showing.
  useEffect(() => () => {
    if (window.location.pathname !== '/') shutterOpenedThisLoad = true;
  }, []);

  useEffect(() => {
    if (!trackRef.current || !rootRef.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parlour = startParlour(trackRef.current, rootRef.current, calm);
    controls.current = parlour;
    return parlour.stop;
  }, []);

  return (
    <section
      ref={trackRef}
      className={styles.track}
      data-first-section
      aria-label="51 Rainbow parlour"
    >
      <div ref={rootRef} className={styles.hero}>
        <h1 className={styles.srOnly}>51 Rainbow Ice Cream, from Surat since 1980</h1>

        <div className={styles.awning} aria-hidden="true">
          {Array.from({ length: 19 }, (_, i) => <i key={i} />)}
        </div>

        <div className={styles.boards} />
        {['left', 'right'].map((side) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={side} className={styles.shelf} data-part="shelf" src={`/home/hero/parlour/shelf-${side}.webp`} alt="" draggable={false} />
        ))}

        <div className={styles.beam} data-part="beam" />
        <svg className={styles.flow} aria-hidden="true">
          <path data-part="stream" />
          {Array.from({ length: BITS }, (_, i) => <image key={i} data-part="bit" />)}
        </svg>

        <div className={styles.machine} aria-hidden="true">
          <svg viewBox="0 0 440 220">
            <path className={styles.lineOrange} d="M64 0V64M376 0V64" strokeWidth="6" />
            <g className={styles.lever}>
              <path className={styles.lineSand} d="M322 162L372 136" strokeWidth="10" />
              <circle className={styles.cream} cx="376" cy="133" r="14" />
            </g>
            <path className={styles.orange} d="M118 136H322V166Q322 186 302 186H138Q118 186 118 166Z" />
            <path className={styles.lineCream} d="M146 152H196M146 166H196" strokeWidth="5" />
            <circle className={styles.cream} cx="294" cy="160" r="9" />
            <path className={styles.sand} d="M184 186H256L246 206H194Z" />
            <path className={styles.black} d="M198 206H242L238 218H202Z" />
          </svg>
          <div className={styles.sign}>
            <span data-part="sign" />
            <i data-part="bar" />
          </div>
        </div>

        {Array.from({ length: SLOTS }, (_, slot) => (
          <button key={slot} type="button" className={styles.glass} data-part="glass" onClick={() => controls.current?.go(slot)}>
            {PARTS.map((part) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={part} alt="" draggable={false} />
            ))}
            <canvas />
            <i />
          </button>
        ))}

        <div className={styles.counter}>
          <div className={styles.belt} data-part="belt" />
          <div className={styles.actions}>
            <Link href="/product">See the full menu</Link>
            <Link href="/storelocator">Find a parlour</Link>
          </div>
        </div>

        <button type="button" className={styles.door} data-part="door" aria-label="Open the parlour" onClick={() => controls.current?.open()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.plate} src="/home/hero/parlour/shutter-sign.webp" width={1196} height={943} alt="" draggable={false} />
          <span className={styles.hint}>Scroll to open</span>
        </button>
        <div className={styles.frame} data-part="frame" aria-hidden="true">
          <i className={styles.rail} />
          <i className={styles.rail} />
          <i className={styles.hood} />
        </div>
      </div>
    </section>
  );
}
