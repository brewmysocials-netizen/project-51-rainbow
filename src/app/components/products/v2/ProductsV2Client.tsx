'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Product } from '@/data/products';
import { ProductCategory } from '@/data/categories';
import { matchesMood, MoodId } from './moodUtils';
import HeroFlavourWheel, { HeroWheelGroup } from './HeroFlavourWheel';
import MoodPickerBar from './MoodPickerBar';
import CategoryStickyBar, { CategoryThumbItem } from './CategoryStickyBar';
import CategoryProductSection from './CategoryProductSection';
import ProductQuickView from './ProductQuickView';
import MyPicksModal from './MyPicksModal';
import WaveDivider from './WaveDivider';
import styles from './ProductsV2.module.css';

const FAVS_STORAGE_KEY = '51r-v2-favs';

export interface CategoryGroup {
  category: ProductCategory;
  products: Product[];
  tintBg: string;
  archFillColor: string;
}

export interface ProductsV2ClientProps {
  groups: CategoryGroup[];
  allProducts: Product[];
}

function readStoredFavs(validIds: Set<string>): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter(
      (id): id is string =>
        typeof id === 'string' && validIds.has(id) && !seen.has(id) && Boolean(seen.add(id))
    );
  } catch {
    return [];
  }
}

function writeStoredFavs(ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or private-mode restriction
  }
}

export default function ProductsV2Client({
  groups,
  allProducts,
}: ProductsV2ClientProps) {
  const [activeSlug, setActiveSlug] = useState<string>(groups[0]?.category.slug ?? 'scoop');
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSlugs, setExpandedSlugs] = useState<Record<string, boolean>>({});
  const [initialLimit, setInitialLimit] = useState(8);

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [favouriteIds, setFavouriteIds] = useState<string[]>([]);
  const [recentPopId, setRecentPopId] = useState<string | null>(null);
  const [isPicksOpen, setIsPicksOpen] = useState(false);
  const [showFloatingDock, setShowFloatingDock] = useState(false);

  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const myPicksBtnRef = useRef<HTMLButtonElement | null>(null);
  const popTimerRef = useRef<number | null>(null);

  const validProductIds = useMemo(
    () => new Set(allProducts.map((p) => p.id)),
    [allProducts]
  );

  // Load saved favourites after mount to avoid hydration mismatches & sync across tabs
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFavouriteIds(readStoredFavs(validProductIds));

    const handleStorage = (e: StorageEvent) => {
      if (e.key === FAVS_STORAGE_KEY) {
        setFavouriteIds(readStoredFavs(validProductIds));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [validProductIds]);

  // Match 2 rows across breakpoints: 4x2 = 8 desktop, 3x2 = 6 tablet, 2x2 = 4 mobile
  useEffect(() => {
    const computeLimit = () => {
      if (window.innerWidth <= 600) return 4;
      if (window.innerWidth <= 1024) return 6;
      return 8;
    };

    const update = () => setInitialLimit(computeLimit());
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Floating dock (My picks + Back to top) visibility on scroll (throttled by rAF)
  useEffect(() => {
    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setShowFloatingDock(window.scrollY > 280);
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Scroll-spy for sticky category bar highlight
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('[data-category-section]')
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const slug = visible[0].target.getAttribute('data-category-section');
          if (slug) setActiveSlug(slug);
        }
      },
      {
        rootMargin: '-220px 0px -55% 0px',
        threshold: 0,
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [searchQuery, selectedMood]);

  useEffect(() => {
    return () => {
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  const heroWheelItems: HeroWheelGroup[] = useMemo(
    () =>
      groups
        .filter((g) => g.products.length > 0)
        .map((g) => ({
          category: g.category,
          leadProduct: g.products[0],
          productCount: g.products.length,
        })),
    [groups]
  );

  const thumbItems: CategoryThumbItem[] = useMemo(
    () =>
      groups.map(({ category, products }) => ({
        category,
        thumbImage: products[0]?.image ?? category.composition,
      })),
    [groups]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltered = normalizedQuery.length > 0 || selectedMood !== null;

  const filteredGroups = useMemo(() => {
    if (!isFiltered) return groups;
    return groups
      .map((group) => ({
        ...group,
        products: group.products.filter(
          (p) =>
            matchesMood(p, selectedMood) &&
            (normalizedQuery.length === 0 ||
              p.name.toLowerCase().includes(normalizedQuery))
        ),
      }))
      .filter((group) => group.products.length > 0);
  }, [groups, isFiltered, selectedMood, normalizedQuery]);

  const matchedCount = useMemo(
    () => filteredGroups.reduce((acc, g) => acc + g.products.length, 0),
    [filteredGroups]
  );

  const favouriteSet = useMemo(() => new Set(favouriteIds), [favouriteIds]);
  const favouriteProducts = useMemo(
    () =>
      favouriteIds
        .map((id) => allProducts.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [favouriteIds, allProducts]
  );

  const handleToggleFavourite = useCallback((productId: string) => {
    setFavouriteIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
      writeStoredFavs(next);
      if (!exists) {
        setRecentPopId(productId);
        if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
        popTimerRef.current = window.setTimeout(() => setRecentPopId(null), 350);
      }
      return next;
    });
  }, []);

  const scrollToCategorySection = useCallback((slug: string) => {
    const el = document.getElementById(`v2-cat-${slug}`);
    if (!el) return;

    const pageEl = el.closest('[data-v2-page]') as HTMLElement | null;
    const rawOffset = pageEl
      ? parseFloat(pageEl.style.getPropertyValue('--v2-sticky-bottom'))
      : NaN;
    const barOffset = Number.isFinite(rawOffset) ? rawOffset : 185;
    const targetY = Math.max(
      0,
      el.getBoundingClientRect().top + window.scrollY - barOffset + 2
    );
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleSelectCategory = (slug: string) => {
    setActiveSlug(slug);
    scrollToCategorySection(slug);
  };

  // Clear mood/search filter first if active, wait for DOM update, then scroll to category
  const handleSeeAllFromHero = useCallback(
    (slug: string) => {
      if (selectedMood !== null || searchQuery.length > 0) {
        setSelectedMood(null);
        setSearchQuery('');
      }
      setActiveSlug(slug);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          scrollToCategorySection(slug);
        });
      });
    },
    [selectedMood, searchQuery, scrollToCategorySection]
  );

  const handleScrollToNextSection = useCallback(() => {
    const moodEl = document.querySelector<HTMLElement>('[aria-label="Pick your mood filter"]');
    if (!moodEl) return;
    const hdr = document.querySelector<HTMLElement>('header');
    const hdrH = hdr ? Math.round(hdr.getBoundingClientRect().height) : 74;
    const drip = window.innerWidth <= 1024 ? 58 : 56;
    const targetY = Math.max(
      0,
      moodEl.getBoundingClientRect().top + window.scrollY - (hdrH + drip) + 4
    );
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleResetFilters = () => {
    setSelectedMood(null);
    setSearchQuery('');
  };

  const handleToggleExpand = (slug: string, sectionEl: HTMLElement | null) => {
    setExpandedSlugs((prev) => {
      const nextExpanded = !prev[slug];
      if (!nextExpanded && sectionEl) {
        window.requestAnimationFrame(() => {
          sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      return { ...prev, [slug]: nextExpanded };
    });
  };

  const handleOpenQuickView = (product: Product, triggerEl: HTMLElement) => {
    lastTriggerRef.current = triggerEl;
    setQuickViewProduct(product);
  };

  const handleCloseQuickView = useCallback(() => {
    setQuickViewProduct(null);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  const handleOpenQuickViewFromPicks = (product: Product) => {
    setIsPicksOpen(false);
    lastTriggerRef.current = myPicksBtnRef.current;
    setQuickViewProduct(product);
  };

  const quickViewGroup = useMemo(() => {
    if (!quickViewProduct) return null;
    return groups.find((g) => g.category.slug === quickViewProduct.categorySlug) ?? null;
  }, [quickViewProduct, groups]);

  return (
    <div data-v2-page="" className={styles.pageInner}>
      <HeroFlavourWheel
        items={heroWheelItems}
        onSeeAllCategory={handleSeeAllFromHero}
        onScrollNext={handleScrollToNextSection}
      />

      <MoodPickerBar
        selectedMood={selectedMood}
        hasActiveFilter={isFiltered}
        matchCount={matchedCount}
        totalCount={allProducts.length}
        onSelectMood={setSelectedMood}
        onResetFilters={handleResetFilters}
      />

      <CategoryStickyBar
        items={thumbItems}
        activeSlug={activeSlug}
        searchQuery={searchQuery}
        totalProducts={allProducts.length}
        onSelectCategory={handleSelectCategory}
        onSearchChange={setSearchQuery}
      />

      <div className={styles.catalogOuter}>
        {filteredGroups.length > 0 ? (
          filteredGroups.map((group, idx) => {
            const prevColor =
              idx === 0 ? '#FFFCEE' : filteredGroups[idx - 1].tintBg;
            const isLast = idx === filteredGroups.length - 1;
            return (
              <React.Fragment key={group.category.slug}>
                <WaveDivider
                  topColor={prevColor}
                  bottomColor={group.tintBg}
                  flip={idx % 2 === 1}
                />
                <CategoryProductSection
                  category={group.category}
                  products={group.products}
                  tintBg={group.tintBg}
                  archFillColor={group.archFillColor}
                  initialCount={initialLimit}
                  isExpanded={Boolean(expandedSlugs[group.category.slug])}
                  isFiltered={isFiltered}
                  highlightProductId={null}
                  favouriteSet={favouriteSet}
                  recentPopId={recentPopId}
                  onToggleExpand={handleToggleExpand}
                  onOpenQuickView={handleOpenQuickView}
                  onToggleFavourite={handleToggleFavourite}
                />
                {isLast && (
                  <WaveDivider
                    topColor={group.tintBg}
                    bottomColor="#FFFCEE"
                    flip={idx % 2 === 0}
                  />
                )}
              </React.Fragment>
            );
          })
        ) : (
          <div className={styles.emptySearchWrap}>
            <div className={styles.emptySearch} role="status">
              <h2 className={styles.emptyTitle}>No treats matched your pick</h2>
              <p className={styles.emptyDesc}>
                Try another mood chip or search word like Kesar, Mango, Chocolate, or Kaju.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className={styles.showToggleBtn}
              >
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Non-overlapping Floating Action Dock (visible once scrolled past hero) */}
      {showFloatingDock && !quickViewProduct && !isPicksOpen && (
        <div className={styles.floatingDock} aria-label="Quick actions">
          <button
            ref={myPicksBtnRef}
            type="button"
            onClick={() => setIsPicksOpen(true)}
            className={styles.myPicksFloatingBtn}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill={favouriteIds.length > 0 ? '#F1592B' : 'none'}
              stroke="#F1592B"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <span>My picks</span>
            <span className={styles.myPicksCount}>{favouriteIds.length}</span>
          </button>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className={styles.backToTopBtn}
            aria-label="Back to top"
          >
            <span aria-hidden="true">↑</span>
            <span className={styles.backToTopLabel}>Back to top</span>
          </button>
        </div>
      )}

      <ProductQuickView
        product={quickViewProduct}
        categoryProducts={quickViewGroup?.products ?? []}
        archFillColor={quickViewGroup?.archFillColor ?? '#FCE3D2'}
        isFavourite={quickViewProduct ? favouriteSet.has(quickViewProduct.id) : false}
        onClose={handleCloseQuickView}
        onSelectProduct={setQuickViewProduct}
        onToggleFavourite={handleToggleFavourite}
      />

      <MyPicksModal
        isOpen={isPicksOpen}
        picks={favouriteProducts}
        onClose={() => {
          setIsPicksOpen(false);
          window.requestAnimationFrame(() => myPicksBtnRef.current?.focus());
        }}
        onRemovePick={handleToggleFavourite}
        onInspectProduct={handleOpenQuickViewFromPicks}
      />
    </div>
  );
}
