"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  merchandiseItems,
  type MerchandiseCategory,
  type MerchandiseItem,
} from "@/app/content/merchandise-data";
import { scrollToTop, usePastFirstSection } from "@/app/components/ui/BackToTop";
import backToTopStyles from "@/app/components/ui/BackToTop.module.css";
import { useMerchLikes } from "./useMerchLikes";
import MyLikesModal from "./MyLikesModal";
import styles from "./MerchandisePage.module.css";

const filters: Array<"All" | MerchandiseCategory> = [
  "All",
  "Apparel",
  "Bags",
  "Drinkware",
  "Stationery",
  "Accessories",
  "Gifts",
];

const ITEM_MAP = new Map<number, MerchandiseItem>(
  merchandiseItems.map((item) => [item.id, item])
);

export default function MerchandisePage() {
  const [activeFilter, setActiveFilter] = useState<"All" | MerchandiseCategory>(
    "All"
  );
  const { likes, toggle } = useMerchLikes();
  const [isLikesOpen, setIsLikesOpen] = useState(false);
  const [recentPopId, setRecentPopId] = useState<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const myLikesBtnRef = useRef<HTMLButtonElement | null>(null);
  const pastFirstSection = usePastFirstSection();

  useEffect(() => {
    return () => {
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
    };
  }, []);

  const visibleItems = useMemo(
    () =>
      activeFilter === "All"
        ? merchandiseItems
        : merchandiseItems.filter((item) => item.category === activeFilter),
    [activeFilter]
  );

  const likeSet = useMemo(() => new Set(likes), [likes]);
  const likedItems = useMemo(
    () =>
      likes
        .map((id) => ITEM_MAP.get(id))
        .filter((item): item is MerchandiseItem => Boolean(item)),
    [likes]
  );

  const handleToggleLike = useCallback(
    (id: number) => {
      const wasLiked = likeSet.has(id);
      toggle(id);
      if (!wasLiked) {
        setRecentPopId(id);
        if (popTimerRef.current !== null) {
          window.clearTimeout(popTimerRef.current);
        }
        popTimerRef.current = window.setTimeout(() => {
          setRecentPopId(null);
        }, 360);
      }
    },
    [likeSet, toggle]
  );

  const showHeart = !isLikesOpen && (likes.length > 0 || pastFirstSection);
  const showArrow = !isLikesOpen && pastFirstSection;

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>51 Rainbow Merchandise</p>
        <h1>Take a little Rainbow with you.</h1>
        <p className={styles.intro}>
          Everyday essentials and keepsakes made to bring a little joy wherever
          you go.
        </p>
        <p className={styles.priceNote}>Suggested retail prices · India · INR</p>
      </header>

      <section className={styles.catalog} aria-label="Merchandise catalog">
        <div className={styles.toolbar}>
          <div
            className={styles.filters}
            role="group"
            aria-label="Filter merchandise by category"
          >
            {filters.map((filter) => (
              <button
                type="button"
                key={filter}
                className={`${styles.filter} ${
                  activeFilter === filter ? styles.filterActive : ""
                }`}
                aria-pressed={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
          <p className={styles.resultCount} aria-live="polite">
            {visibleItems.length} {visibleItems.length === 1 ? "item" : "items"}
          </p>
        </div>

        <div className={styles.grid}>
          {visibleItems.map((item) => {
            const isLiked = likeSet.has(item.id);
            const isPopping = recentPopId === item.id;

            return (
              <article className={styles.product} key={item.id}>
                <div className={styles.imageFrame}>
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 700px) 30vw, (max-width: 1000px) 30vw, 25vw"
                    className={styles.image}
                  />
                  <button
                    type="button"
                    onClick={() => handleToggleLike(item.id)}
                    aria-pressed={isLiked}
                    aria-label={
                      isLiked
                        ? `Remove ${item.name} from My Likes`
                        : `Like ${item.name}`
                    }
                    className={`${styles.heartBtn} ${
                      isLiked ? styles.heartBtnActive : ""
                    } ${isPopping ? styles.heartBtnPop : ""}`}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill={isLiked ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                  </button>
                </div>
                <h2>{item.name}</h2>
                <p className={styles.price}>{item.price}</p>
              </article>
            );
          })}
        </div>
      </section>

      {(showHeart || showArrow) && (
        <div className={styles.floatingDock} aria-label="Quick actions">
          {showHeart && (
            <button
              ref={myLikesBtnRef}
              type="button"
              onClick={() => setIsLikesOpen(true)}
              className={styles.myLikesFloatingBtn}
              aria-label={`My Likes (${likes.length} saved)`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill={likes.length > 0 ? "#F1592B" : "none"}
                stroke="#F1592B"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span className={styles.myLikesCount} aria-hidden="true">
                {likes.length}
              </span>
            </button>
          )}

          {showArrow && (
            <button
              type="button"
              onClick={scrollToTop}
              className={`${backToTopStyles.button} ${backToTopStyles.docked}`}
              aria-label="Back to top"
            >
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
          )}
        </div>
      )}

      <MyLikesModal
        isOpen={isLikesOpen}
        likedItems={likedItems}
        onClose={() => {
          setIsLikesOpen(false);
          window.requestAnimationFrame(() => myLikesBtnRef.current?.focus());
        }}
        onRemoveLike={toggle}
      />
    </main>
  );
}
