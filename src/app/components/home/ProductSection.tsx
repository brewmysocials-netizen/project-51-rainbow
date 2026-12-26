'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import styles from './ProductSection.module.css';

type Category = 'All' | 'Falooda' | 'Coco' | 'Smoothies' | 'Shakes' | 'Classics';

interface ProductItem {
  name: string;
  image: string;
  category: Exclude<Category, 'All'>;
}

const CATEGORIES: Category[] = ['All', 'Falooda', 'Coco', 'Smoothies', 'Shakes', 'Classics'];

const PRODUCTS: ProductItem[] = [
  { name: 'Black Currant Falooda', image: '/home/product/a1.webp', category: 'Falooda' },
  { name: 'Kaju Coco', image: '/home/product/a3.webp', category: 'Coco' },
  { name: 'Dark Chocolate Smoothie', image: '/home/product/a4.webp', category: 'Smoothies' },
  { name: 'Pista Malai Thickshake', image: '/home/product/a5.webp', category: 'Shakes' },
  { name: 'Lassi', image: '/home/product/a2.webp', category: 'Classics' },
  { name: 'Rajbhog Falooda', image: '/home/product/b1.webp', category: 'Falooda' },
  { name: 'Ice Cream Coco', image: '/home/product/b3.webp', category: 'Coco' },
  { name: 'Black Currant Smoothie', image: '/home/product/b4.webp', category: 'Smoothies' },
  { name: 'Kaju Gulkand Thickshake', image: '/home/product/b5.webp', category: 'Shakes' },
  { name: 'Fruit Salad', image: '/home/product/c2.webp', category: 'Classics' },
  { name: 'Green Pista Falooda', image: '/home/product/c1.webp', category: 'Falooda' },
  { name: 'Nutella Coco', image: '/home/product/c3.webp', category: 'Coco' },
  { name: 'Strawberry Smoothie', image: '/home/product/c4.webp', category: 'Smoothies' },
  { name: 'Choco Rock Brownie Thickshake', image: '/home/product/c5.webp', category: 'Shakes' },
  { name: 'Kaju Anjeer Milkshake', image: '/home/product/b2.webp', category: 'Shakes' },
];

export default function ProductSection() {
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const scrollerRef = useRef<HTMLDivElement>(null);

  const visibleProducts = useMemo(() => {
    if (activeCategory === 'All') return PRODUCTS;
    return PRODUCTS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const cardStep = window.innerWidth < 700 ? 240 : 308;
    el.scrollBy({ left: direction * cardStep, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: Category) => {
    setActiveCategory(cat);
    scrollerRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  return (
    <section className={styles.section} aria-labelledby="product-section-title">
      <div className={styles.container}>
        <div className={styles.headerRow}>
          <h2 id="product-section-title" className={styles.title}>
            Meet your next favourite
          </h2>
          <Link href="/product" className={styles.menuLink}>
            See the full menu
          </Link>
        </div>

        <div className={styles.controlsRow}>
          <div className={styles.filters} role="group" aria-label="Filter menu by category">
            {CATEGORIES.map((category) => {
              const selected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectCategory(category)}
                  className={`${styles.filterBtn} ${selected ? styles.filterBtnActive : ''}`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className={styles.arrows}>
            <button
              type="button"
              className={styles.arrowBtn}
              aria-label="Scroll products left"
              onClick={() => scrollByStep(-1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className={styles.arrowBtn}
              aria-label="Scroll products right"
              onClick={() => scrollByStep(1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className={styles.scroller}
        role="region"
        aria-label="Featured desserts carousel"
      >
        <div className={styles.track}>
          {visibleProducts.map((product, index) => {
            const isOrange = index % 2 === 0;
            return (
              <div key={product.name} className={styles.item}>
                <Link href="/product" className={styles.cardLink}>
                  <div className={styles.archStage}>
                    <div
                      className={`${styles.niche} ${
                        isOrange ? styles.nicheOrange : styles.nicheCream
                      }`}
                    />
                    <div className={styles.cupWrap}>
                      <Image
                        src={product.image}
                        alt={product.name}
                        width={540}
                        height={840}
                        sizes="(max-width: 700px) 220px, 280px"
                        className={styles.cup}
                      />
                    </div>
                  </div>
                  <div className={styles.shelfLine} aria-hidden="true" />
                  <h3 className={styles.name}>{product.name}</h3>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
