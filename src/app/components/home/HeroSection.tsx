'use client';

import { useEffect, useRef } from 'react';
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
  /** Bottles need a thinner stream */
  narrow?: boolean;
};

const DESSERTS: Dessert[] = [
  { name: 'Red Rose Falooda', id: 'rose', ratio: 421 / 683, fillTop: 0.215, pour: ['#a80f3c', '#e0325f', '#ee9db4', '#f7e6e4'], bit: '/home/hero/rose.png' },
  { name: 'Chocolate Chips Coco', id: 'choco', ratio: 433 / 683, fillTop: 0.185, pour: ['#a8716a', '#bd8980'], bit: '/home/hero/choco.png' },
  { name: 'Badam Shake', id: 'badam', ratio: 393 / 682, fillTop: 0.125, pour: ['#dcc58c', '#ead9a6'], bit: '/home/hero/almonds.png' },
  { name: 'Mango Smoothie', id: 'mango', ratio: 230 / 690, fillTop: 0.062, pour: ['#f0c22c', '#f9d84a'], bit: '/home/hero/mango.png', narrow: true },
];

/** Seconds after a glass stops under the machine. `move` is the length of the ride to the next stop. */
const TIME = { pour: 0.3, full: 2.5, heap: 2.6, land: 2.98, label: 3.25, stamp: 3.5, hold: 5.1, move: 1.15 };
const PARTS = ['empty', 'full', 'heap', 'label'];
const SLOTS = 7;
const BITS = 6;
const TICK = 44; // px between the marks on the belt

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

type Controls = { go: (slot: number) => void; setRunning: (on: boolean) => void; setOpen: (on: boolean) => void };

/** Runs the counter. It writes straight to the DOM, so React does not re-render on every frame. */
function startParlour(root: HTMLElement, track: HTMLElement, calm: boolean): Controls & { stop: () => void } {
  const find = <T extends Element>(name: string) => root.querySelector<T>(`[data-part="${name}"]`)!;
  const sign = find<HTMLElement>('sign');
  const bar = find<HTMLElement>('bar');
  const beam = find<HTMLElement>('beam');
  const belt = find<HTMLElement>('belt');
  const door = find<HTMLElement>('door');
  const stream = find<SVGPathElement>('stream');
  const bits = [...root.querySelectorAll<SVGImageElement>('[data-part="bit"]')];
  const slots = [...root.querySelectorAll<HTMLButtonElement>('[data-part="glass"]')];

  let width = 0;
  let geo = { u: 1, nozzle: 0, base: 0, big: 0, gap: 0 };
  let pos = 0; // which glass is under the machine; fractions mean it is moving
  let from = 0;
  let to = 0;
  let travel = 1;
  let t = calm ? TIME.stamp : 0;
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
    const counter = 22;
    const awning = w <= 860 ? 60 : 74;
    const u = Math.min(1, (w - 28) / 440, Math.max(0.66, (h - counter) / 554));
    const top = awning + 20 * u;
    const nozzle = top + 158 * u;
    const base = h - counter + 13;
    const big = Math.min((base - nozzle - 30 * u) * 0.74, w * 0.76, 400);
    width = w;
    geo = { u, nozzle, base, big, gap: tall ? Math.max(w * 0.37, big * 0.44) : Math.min(w * 0.205, 300) };
    root.style.setProperty('--counter', `${counter}px`);
    root.style.setProperty('--machine-top', `${top}px`);
    root.style.setProperty('--u', String(u));
    beam.style.top = `${nozzle - 34 * u}px`;
    beam.style.height = `${base - nozzle + 30 * u}px`;
    beam.style.width = `${big * 1.25}px`;
  }

  /** Shows one glass at time s and returns its squash (1 = normal). */
  function dress(el: HTMLElement, d: Dessert, s: number) {
    const [, full, heap, label] = [...el.children] as HTMLElement[];
    const level = clamp((s - TIME.pour - 0.2) / (TIME.full - TIME.pour - 0.2));
    const landed = s >= TIME.land;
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
    const stamp = clamp((s - TIME.label) / (TIME.stamp - TIME.label));
    label.style.opacity = String(clamp(stamp * 3));
    label.style.transform = `scale(${1 + (1 - stamp) ** 2 * 0.9})`;
    const bounce = (x: number) => (x > 0 && x < 0.5 ? Math.exp(-7 * x) * Math.sin(x * 26) : 0);
    return 1 - 0.1 * bounce(s - TIME.land) - 0.09 * bounce(s - TIME.stamp);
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
        [...el.children].forEach((img, i) => img.setAttribute('src', `/home/hero/parlour/${d.id}-${PARTS[i]}.webp`));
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
    } else if (done.has(to) || t >= TIME.label) setSign(d.name);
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
      started = true;
      t = 0;
    }
    if (t >= TIME.stamp + 0.5) done.add(to);
    if (t >= TIME.hold) goTo(to + 1);
    else draw();
  }

  function setOpen(on: boolean) {
    open = on;
    root.toggleAttribute('data-open', on);
    door.inert = on;
    if (!on) root.removeAttribute('data-pouring');
  }

  function scrollToOpen(on: boolean) {
    if (calm) {
      setOpen(on);
      door.style.transform = on ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 0, 0)';
      return;
    }
    const dist = Math.max(0, track.offsetHeight - root.offsetHeight);
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    window.scrollTo({ top: on ? trackTop + dist : trackTop, behavior: 'smooth' });
  }

  function syncShutter() {
    if (calm) {
      setOpen(true);
      door.style.transform = 'translate3d(0, -100%, 0)';
      return;
    }
    const dist = Math.max(1, track.offsetHeight - root.offsetHeight);
    const p = clamp(-track.getBoundingClientRect().top / dist);
    door.style.transform = `translate3d(0, ${(-p * 100).toFixed(3)}%, 0)`;
    setOpen(p >= 0.85);
  }

  DESSERTS.forEach((d) => PARTS.forEach((part) => { new Image().src = `/home/hero/parlour/${d.id}-${part}.webp`; }));
  const resize = new ResizeObserver(() => { layout(); draw(); syncShutter(); });
  resize.observe(root);
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  seen.observe(root);
  window.addEventListener('scroll', syncShutter, { passive: true });
  layout();
  draw();
  syncShutter();
  document.fonts.ready.then(() => { signText = ''; draw(); });
  frame = requestAnimationFrame(loop);

  return {
    go: (slot) => goTo(slotGlass[slot]),
    setRunning: (on) => {
      running = on;
      if (!on) root.removeAttribute('data-pouring');
    },
    setOpen: scrollToOpen,
    stop: () => {
      window.removeEventListener('scroll', syncShutter);
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      setOpen(false);
    },
  };
}

export default function HeroSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const controls = useRef<Controls | null>(null);

  useEffect(() => {
    if (!rootRef.current || !trackRef.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parlour = startParlour(rootRef.current, trackRef.current, calm);
    controls.current = parlour;
    return parlour.stop;
  }, []);

  return (
    <div ref={trackRef} className={styles.track} data-hero-track>
      <section ref={rootRef} className={styles.hero} aria-label="51 Rainbow parlour">
        <h1 className={styles.srOnly}>51 Rainbow Ice Cream, from Surat since 1980</h1>

        <div className={styles.awning} aria-hidden="true">
          {Array.from({ length: 19 }, (_, i) => <i key={i} />)}
        </div>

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
          </button>
        ))}

        <div className={styles.counter} aria-hidden="true">
          <div className={styles.belt} data-part="belt" />
        </div>

        <button type="button" className={styles.door} data-part="door" aria-label="Scroll or tap to open the parlour" onClick={() => controls.current?.setOpen(true)}>
          <span className={styles.doorBox}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/nav-foot/v-orange.webp" alt="51 Rainbow Since 1980" width={285} height={234} draggable={false} />
          </span>
          <span className={styles.scrollPrompt}>Scroll to open</span>
        </button>
      </section>
    </div>
  );
}
