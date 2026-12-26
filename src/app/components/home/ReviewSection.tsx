'use client';

import { useCallback, useEffect, useState } from 'react';
import { REVIEWS } from '@/data/reviews';
import styles from './ReviewSection.module.css';

const AUTO_ADVANCE_MS = 7000;

export default function ReviewSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const count = REVIEWS.length;
  const activeReview = REVIEWS[activeIndex];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((i) => (i - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    setActiveIndex((i) => (i + 1) % count);
  }, [count]);

  useEffect(() => {
    if (paused || hovered || focused || reducedMotion) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setActiveIndex((i) => (i + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [paused, hovered, focused, reducedMotion, count]);

  const showName = activeReview.name && activeReview.name !== 'TODO';
  const showArea = activeReview.area && activeReview.area !== 'TODO';
  const hasAttribution = showName || showArea;

  return (
    <section
      className={styles.section}
      aria-labelledby="review-title"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      <div className={styles.grid}>
        <div className={styles.copyCol}>
          <h2 id="review-title" className={styles.title}>
            <span className={styles.titleLineTop}>Big smiles.</span>{' '}
            <span className={styles.titleLineBottom}>Even bigger cravings.</span>
          </h2>

          <div className={styles.quoteBlock} aria-live="polite" aria-atomic="true">
            <blockquote className={styles.quote}>
              <p>“{activeReview.quote}”</p>
            </blockquote>

            {hasAttribution && (
              <p className={styles.attribution}>
                {showName && <span className={styles.attrName}>{activeReview.name}</span>}
                {showName && showArea && ' · '}
                {showArea && <span className={styles.attrArea}>{activeReview.area}</span>}
              </p>
            )}
          </div>

          <div className={styles.controls} role="group" aria-label="Review controls">
            <button
              type="button"
              className={styles.controlBtn}
              onClick={goPrev}
              aria-label="Previous review"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              className={styles.controlBtn}
              onClick={goNext}
              aria-label="Next review"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            {!reducedMotion && (
              <button
                type="button"
                className={styles.pauseBtn}
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play reviews automatically' : 'Pause reviews'}
                aria-pressed={paused}
              >
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <path d={paused ? 'M3 1l10 6-10 6z' : 'M2 1h3.5v12H2zM8.5 1H12v12H8.5z'} />
                </svg>
                <span>{paused ? 'Play' : 'Pause'}</span>
              </button>
            )}
          </div>
        </div>

        <div className={styles.peopleCol}>
          {reducedMotion ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={activeReview.image}
              src={`${activeReview.image}-poster.webp`}
              alt={activeReview.alt}
              className={styles.peopleMedia}
            />
          ) : (
            <video
              key={activeReview.image}
              className={styles.peopleMedia}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster={`${activeReview.image}-poster.webp`}
              aria-label={activeReview.alt}
            >
              <source src={`${activeReview.image}.webm`} type="video/webm" />
              <source src={`${activeReview.image}.mp4`} type="video/mp4" />
            </video>
          )}
        </div>
      </div>
    </section>
  );
}
