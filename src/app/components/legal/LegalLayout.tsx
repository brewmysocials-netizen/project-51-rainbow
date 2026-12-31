'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import styles from './LegalLayout.module.css';

export type LegalSection = { id: string; title: string };

/** Section list on the left, policy text on the right. The list stays in place while the text scrolls. */
export default function LegalLayout({ label, sections, children }: { label: string; sections: LegalSection[]; children: ReactNode }) {
  const [active, setActive] = useState(sections[0]?.id);
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);

  // Mark the section being read
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = sections[0]?.id;
      for (const { id } of sections) {
        const el = document.getElementById(id);
        if (!el) continue;
        const line = parseFloat(getComputedStyle(el).scrollMarginTop) + 24;
        if (el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sections]);

  // On short screens the list scrolls by itself, so keep the marked link in view
  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>('[aria-current]');
    if (!list || !link || list.scrollHeight <= list.clientHeight) return;
    list.scrollTop = link.offsetTop - list.clientHeight / 2 + link.offsetHeight / 2;
  }, [active]);

  return (
    <div className={styles.layout}>
      <nav className={styles.toc} aria-label={`${label} sections`}>
        <h2 className={styles.tocTitle}>Quick Section Links</h2>
        <button type="button" className={styles.toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
          Quick Section Links
          <svg viewBox="0 0 16 10" aria-hidden="true"><path d="m2 2 6 6 6-6" /></svg>
        </button>
        <ol ref={listRef} className={open ? `${styles.list} ${styles.open}` : styles.list}>
          {sections.map(({ id, title }, i) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={active === id ? 'location' : undefined} onClick={() => setOpen(false)}>
                <span aria-hidden="true">{i + 1}.</span>
                {title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
