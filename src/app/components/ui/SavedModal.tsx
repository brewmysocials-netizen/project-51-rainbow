'use client';

import React, { useEffect, useRef } from 'react';
import styles from './SavedModal.module.css';

interface SavedModalProps {
  isOpen: boolean;
  titleId: string;
  eyebrow?: string;
  title: string;
  closeAriaLabel: string;
  onClose: () => void;
  children: React.ReactNode;
}

export default function SavedModal({
  isOpen,
  titleId,
  eyebrow = 'SAVED ON THIS DEVICE',
  title,
  closeAriaLabel,
  onClose,
  children,
}: SavedModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.card}>
        <div className={styles.sheetHandle} aria-hidden="true" />

        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>{eyebrow}</span>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label={closeAriaLabel}
          >
            ×
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
