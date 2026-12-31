'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import styles from './Navbar.module.css';

const leftNavItems = [
  { label: 'Franchise', href: '/franchise' },
  { label: 'Store Locator', href: '/storelocator' },
];

const rightNavItems = [
  { label: 'Legacy', href: '/legacy' },
  { label: 'Product', href: '/product' },
  { label: 'Gallery', href: '/gallery' },
];

const mobileNavItems = [
  { label: 'Home', href: '/' },
  ...rightNavItems,
  ...leftNavItems,
];

function isCurrentPath(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showOnHome, setShowOnHome] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth > 1024) setMenuOpen(false);
      setScrolled((wasScrolled) => (wasScrolled ? window.scrollY > 24 : window.scrollY > 80));
      if (isHome) {
        const heroTrack = document.querySelector('main > section');
        const pastHero = heroTrack
          ? heroTrack.getBoundingClientRect().bottom <= 140
          : window.scrollY > window.innerHeight - 140;
        setShowOnHome(pastHero);
        if (!pastHero) setMenuOpen(false);
      } else {
        setShowOnHome(true);
      }
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [isHome]);

  // While the side menu is open the page behind it stays still, and Escape closes the menu
  useEffect(() => {
    if (!menuOpen) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      root.style.overflow = overflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const isHidden = isHome && !showOnHome;

  return (
    <header
      className={`${styles.header} ${scrolled ? styles.scrolled : ''} ${isHome ? styles.headerOverlay : ''} ${isHidden ? styles.headerHidden : ''}`}
      aria-hidden={isHidden || undefined}
      inert={isHidden}
    >
      <div className={styles.inner}>
        <nav className={styles.leftNav} aria-label="Left navigation">
          {leftNavItems.map((item) => {
            const active = isCurrentPath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.link} ${active ? styles.linkActive : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/"
          className={styles.brand}
          aria-label="Rainbow Home"
          aria-current={pathname === '/' ? 'page' : undefined}
        >
          <Image
            src="/home/nav-foot/h-cream.webp"
            alt="Rainbow Ice Cream"
            width={579}
            height={105}
            sizes="(max-width: 480px) 140px, (max-width: 1000px) 160px, 240px"
            priority
            className={styles.logo}
          />
        </Link>

        <nav className={styles.rightNav} aria-label="Right navigation">
          {rightNavItems.map((item) => {
            const active = isCurrentPath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.link} ${active ? styles.linkActive : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/contact"
            className={styles.contact}
            aria-current={isCurrentPath(pathname, '/contact') ? 'page' : undefined}
          >
            Contact
          </Link>
        </nav>

        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
        >
          <span className={styles.menuIconLine} />
          <span className={styles.menuIconLine} />
          <span className={styles.menuIconLine} />
        </button>
      </div>

      <div
        className={`${styles.menuBackdrop} ${menuOpen ? styles.menuBackdropOpen : ''}`}
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
      />

      <nav
        id="mobile-navigation"
        className={`${styles.mobileNav} ${menuOpen ? styles.mobileNavOpen : ''}`}
        aria-label="Main navigation"
        aria-hidden={!menuOpen}
      >
        {mobileNavItems.map((item) => {
          const active = isCurrentPath(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.mobileLink} ${active ? styles.mobileLinkActive : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
              tabIndex={menuOpen ? 0 : -1}
            >
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/contact"
          className={`${styles.contact} ${styles.mobileContact}`}
          aria-current={isCurrentPath(pathname, '/contact') ? 'page' : undefined}
          onClick={() => setMenuOpen(false)}
          tabIndex={menuOpen ? 0 : -1}
        >
          Contact
        </Link>
      </nav>
    </header>
  );
}
