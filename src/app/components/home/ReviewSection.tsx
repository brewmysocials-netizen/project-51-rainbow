'use client';

import { useEffect, useState } from 'react';
import { REVIEWS } from '@/data/reviews';
import styles from './ReviewSection.module.css';

const REVIEW_DURATION_MS = 3600; // 3-4 seconds per review
const FRAME_INTERVAL_MS = 400;   // Cycles the 3 frames repeatedly like a GIF

export default function ReviewSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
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

  // Preload the next review's 3 frames so transitions are instant with no flash
  useEffect(() => {
    const nextReview = REVIEWS[(activeIndex + 1) % count];
    nextReview.frames.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [activeIndex, count]);

  // Cycle reviews every 3.6 seconds (resets GIF frame to 0 on each new review)
  useEffect(() => {
    if (hovered || reducedMotion) return;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setActiveIndex((i) => (i + 1) % count);
        setFrameIndex(0);
      }
    }, REVIEW_DURATION_MS);
    return () => window.clearInterval(id);
  }, [hovered, reducedMotion, count]);

  // Repeat the 3 frames of the active review rapidly like a GIF
  useEffect(() => {
    if (hovered || reducedMotion) return;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setFrameIndex((f) => (f + 1) % activeReview.frames.length);
      }
    }, FRAME_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [hovered, reducedMotion, activeReview.frames.length]);

  const showName = activeReview.name && activeReview.name !== 'TODO';
  const showArea = activeReview.area && activeReview.area !== 'TODO';
  const hasAttribution = showName || showArea;
  const shownFrame = reducedMotion ? 0 : frameIndex;

  return (
    <section
      className={styles.section}
      aria-labelledby="review-title"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={styles.grid}>
        <div className={styles.copyCol}>
          <h2 id="review-title" className={styles.title}>
            <span className={styles.titleLineTop}>Big Smiles.</span>{' '}
            <span className={styles.titleLineBottom}>Even Bigger Cravings.</span>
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
        </div>

        <div className={styles.peopleCol}>
          {activeReview.frames.map((src, idx) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt={idx === shownFrame ? activeReview.alt : ''}
              aria-hidden={idx !== shownFrame}
              draggable={false}
              className={`${styles.peopleMedia} ${idx === shownFrame ? styles.peopleFrameActive : ''}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
