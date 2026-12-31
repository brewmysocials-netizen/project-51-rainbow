'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from '@/app/components/common/SiteImage';
import { ProductCategory } from '@/data/categories';
import styles from './ProductsV2.module.css';

export interface CategoryThumbItem {
  category: ProductCategory;
  thumbImage: string;
}

export interface CategoryStickyBarProps {
  items: CategoryThumbItem[];
  activeSlug: string;
  searchQuery: string;
  totalProducts: number;
  onSelectCategory: (slug: string) => void;
  onSearchChange: (value: string) => void;
}

export default function CategoryStickyBar({
  items,
  activeSlug,
  searchQuery,
  totalProducts,
  onSelectCategory,
  onSearchChange,
}: CategoryStickyBarProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const wasDraggedRef = useRef(false);
  const dragRef = useRef<{
    startX: number;
    startLeft: number;
    lastX: number;
    lastTime: number;
    velocity: number;
  } | null>(null);

  const [isStuck, setIsStuck] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [pillPos, setPillPos] = useState<{ left: number; width: number } | null>(null);

  const searchExpanded = isSearchOpen || searchQuery.length > 0;

  const updateRailScrollState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanScrollLeft(rail.scrollLeft > 4);
    setCanScrollRight(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4);
  }, []);

  const syncGlidingPill = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const activeBtn = rail.querySelector<HTMLElement>(`[data-cat-pill="${activeSlug}"]`);
    if (!activeBtn) return;

    setPillPos({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
    });
  }, [activeSlug]);

  // Measure header bottom + sticky bar height accurately for seam-free docking & jump offsets
  useEffect(() => {
    const syncOffsets = () => {
      const pageEl = barRef.current?.closest('[data-v2-page]') as HTMLElement | null;
      const headerEl = document.querySelector<HTMLElement>('header');
      if (!pageEl) return;

      const headerRect = headerEl ? headerEl.getBoundingClientRect() : null;
      const headerH = headerRect ? Math.round(headerRect.height) : 64;
      let dripExtra = window.innerWidth <= 1024 ? 57 : 56;
      if (headerEl) {
        const afterStyle = window.getComputedStyle(headerEl, '::after');
        const afterH = parseFloat(afterStyle.height);
        const afterTop = parseFloat(afterStyle.top);
        if (Number.isFinite(afterH) && afterH > 0) {
          dripExtra = Number.isFinite(afterTop)
            ? Math.max(0, Math.ceil(afterTop - headerH + afterH))
            : Math.ceil(afterH);
        }
      }
      const stickyTop = (headerRect ? Math.round(headerRect.bottom) : headerH) + dripExtra;
      pageEl.style.setProperty('--v2-sticky-top', `${stickyTop}px`);

      if (barRef.current) {
        const barH = Math.round(barRef.current.getBoundingClientRect().height);
        pageEl.style.setProperty('--v2-sticky-bottom', `${stickyTop + barH}px`);
      }
    };

    syncOffsets();
    const hdrEl = document.querySelector<HTMLElement>('header');
    const hdrRo =
      typeof ResizeObserver !== 'undefined' && hdrEl
        ? new ResizeObserver(syncOffsets)
        : null;
    if (hdrRo && hdrEl) hdrRo.observe(hdrEl);

    window.addEventListener('resize', syncOffsets);
    return () => {
      hdrRo?.disconnect();
      window.removeEventListener('resize', syncOffsets);
    };
  }, [searchExpanded]);

  // Track stuck state accurately against dynamic --v2-sticky-top
  useEffect(() => {
    let rafId: number | null = null;
    const checkStuck = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const sentinel = sentinelRef.current;
        const bar = barRef.current;
        if (!sentinel || !bar) return;
        const stickyTop = parseFloat(window.getComputedStyle(bar).top) || 120;
        setIsStuck(sentinel.getBoundingClientRect().top <= stickyTop + 1);
      });
    };

    checkStuck();
    window.addEventListener('scroll', checkStuck, { passive: true });
    window.addEventListener('resize', checkStuck);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', checkStuck);
      window.removeEventListener('resize', checkStuck);
    };
  }, []);

  // Update edge fade & gliding pill size/position
  useEffect(() => {
    updateRailScrollState();
    syncGlidingPill();

    const rail = railRef.current;
    if (!rail) return;

    const ro = new ResizeObserver(() => {
      updateRailScrollState();
      syncGlidingPill();
    });
    ro.observe(rail);

    let alive = true;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (alive) {
          updateRailScrollState();
          syncGlidingPill();
        }
      });
    }

    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [updateRailScrollState, syncGlidingPill, searchExpanded]);

  // Smoothly scroll active category chip into view inside horizontal rail
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const activeBtn = rail.querySelector<HTMLElement>(`[data-cat-pill="${activeSlug}"]`);
    if (!activeBtn) return;

    const targetLeft =
      activeBtn.offsetLeft - rail.clientWidth / 2 + activeBtn.offsetWidth / 2;
    rail.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
    syncGlidingPill();
  }, [activeSlug, syncGlidingPill]);

  const handleOpenSearch = () => {
    setIsSearchOpen(true);
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  };

  const handleCloseSearch = () => {
    onSearchChange('');
    setIsSearchOpen(false);
  };

  // Mouse users slide the tabs by dragging. Touch screens already scroll the rail natively.
  const handleRailPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    wasDraggedRef.current = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragRef.current = {
      startX: e.clientX,
      startLeft: e.currentTarget.scrollLeft,
      lastX: e.clientX,
      lastTime: e.timeStamp,
      velocity: 0,
    };
  };

  const handleRailPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const rail = e.currentTarget;
    if (!wasDraggedRef.current) {
      if (e.buttons === 0) {
        dragRef.current = null;
        return;
      }
      if (Math.abs(e.clientX - drag.startX) < 5) return;
      wasDraggedRef.current = true;
      rail.setPointerCapture(e.pointerId);
      rail.dataset.dragging = 'true';
    }
    const elapsed = Math.max(1, e.timeStamp - drag.lastTime);
    drag.velocity = 0.7 * ((drag.lastX - e.clientX) / elapsed) + 0.3 * drag.velocity;
    drag.lastX = e.clientX;
    drag.lastTime = e.timeStamp;
    rail.scrollLeft = drag.startLeft + drag.startX - e.clientX;
  };

  const handleRailPointerEnd = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    const rail = e.currentTarget;
    delete rail.dataset.dragging;
    // A quick flick glides on a little; a slow drag stops where it is let go
    const isFlick = e.timeStamp - drag.lastTime < 80 && Math.abs(drag.velocity) > 0.25;
    if (wasDraggedRef.current && isFlick) rail.scrollBy({ left: drag.velocity * 220 });
  };

  // Letting go after a drag must not open the tab under the mouse
  const handleRailClickCapture = (e: React.MouseEvent) => {
    if (!wasDraggedRef.current) return;
    wasDraggedRef.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const fadeAttr =
    canScrollLeft && canScrollRight
      ? 'both'
      : canScrollLeft
        ? 'left'
        : canScrollRight
          ? 'right'
          : 'none';

  return (
    <>
      <div ref={sentinelRef} className={styles.stickySentinel} aria-hidden="true" />
      <div
        ref={barRef}
        className={`${styles.stickyBarWrap} ${isStuck ? styles.stickyBarStuck : ''}`}
        role="region"
        aria-label="Category quick jump and search"
      >
        <div className={styles.stickyBarInner}>
          <div className={styles.railOuter}>
            <nav
              ref={railRef}
              onScroll={updateRailScrollState}
              onPointerDown={handleRailPointerDown}
              onPointerMove={handleRailPointerMove}
              onPointerUp={handleRailPointerEnd}
              onPointerCancel={handleRailPointerEnd}
              onClickCapture={handleRailClickCapture}
              onDragStart={(e) => e.preventDefault()}
              data-fade={fadeAttr}
              className={styles.thumbRail}
              aria-label="Product collections"
            >
              {pillPos && (
                <span
                  aria-hidden="true"
                  className={styles.glidingPill}
                  style={{
                    width: `${pillPos.width}px`,
                    transform: `translate3d(${pillPos.left}px, -50%, 0)`,
                  }}
                />
              )}

              {items.map(({ category, thumbImage }) => {
                const isActive = category.slug === activeSlug;
                return (
                  <button
                    key={category.slug}
                    type="button"
                    data-cat-pill={category.slug}
                    onClick={() => onSelectCategory(category.slug)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`${styles.catThumbBtn} ${
                      isActive ? styles.catThumbActive : ''
                    }`}
                  >
                    <span className={styles.catThumbCircle} aria-hidden="true">
                      <Image
                        src={thumbImage}
                        alt=""
                        width={32}
                        height={32}
                        loading="lazy"
                        className={styles.catThumbImg}
                        sizes="32px"
                      />
                    </span>
                    <span>{category.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div
            className={`${styles.searchControl} ${
              searchExpanded ? styles.searchControlOpen : ''
            }`}
          >
            {!searchExpanded ? (
              <button
                type="button"
                onClick={handleOpenSearch}
                className={styles.searchIconBtn}
                aria-label={`Search ${totalProducts} treats`}
                aria-expanded="false"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            ) : (
              <div className={styles.searchFieldBox}>
                <span className={styles.searchIcon} aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </span>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      handleCloseSearch();
                    }
                  }}
                  placeholder={`Search ${totalProducts} treats...`}
                  aria-label="Search products by name"
                  className={styles.searchInput}
                />
                <button
                  type="button"
                  onClick={handleCloseSearch}
                  className={styles.searchClear}
                  aria-label="Close and clear product search"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
