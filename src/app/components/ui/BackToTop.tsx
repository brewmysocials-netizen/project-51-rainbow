'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './BackToTop.module.css';

/** These pages show the arrow inside their own quick buttons, or do not need it. */
const SKIP = ['/admin', '/merchandise'];

/** True after the first section of the page has been scrolled away. */
export function usePastFirstSection() {
  const pathname = usePathname();
  const [past, setPast] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const hero = document.querySelector<HTMLElement>('[data-first-section]');
      const line = window.innerHeight * 0.2;
      setPast(
        hero
          ? hero.getBoundingClientRect().bottom < line
          : window.scrollY > window.innerHeight * 0.8,
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  return past;
}

export function scrollToTop() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}

export default function BackToTop() {
  const pathname = usePathname();
  const past = usePastFirstSection();
  const skip =
    pathname === '/products' ||
    SKIP.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (skip || !past) return null;

  return (
    <button type="button" className={styles.button} onClick={scrollToTop} aria-label="Back to top">
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
    </button>
  );
}
