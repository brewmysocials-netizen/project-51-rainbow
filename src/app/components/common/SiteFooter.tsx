import Image from 'next/image';
import Link from 'next/link';
import styles from './SiteFooter.module.css';

// TODO: Replace /home/nav-foot/h-orange.webp (579x105) with a vector SVG or >=2400px-wide image for crisp scaling at large footer sizes.

const footerPeople = [
  {
    src: '/home/footer-4.webp',
    className: styles.personLeft,
    width: 768,
    height: 1376,
  },
  {
    src: '/home/footer-3.webp',
    className: styles.personMiddle,
    width: 768,
    height: 1376,
  },
  {
    src: '/home/footer-1.webp',
    className: styles.personCouple,
    width: 928,
    height: 1152,
  },
  {
    src: '/home/footer-2.webp',
    className: styles.personRight,
    width: 768,
    height: 1376,
  },
];

const footerColumns = [
  {
    heading: 'Explore',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Legacy', href: '/legacy' },
      { label: 'Product', href: '/product' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'Blogs', href: '/blogs' },
    ],
  },
  {
    heading: 'Visit',
    links: [
      { label: 'Store Locator', href: '/storelocator' },
      { label: 'Events', href: '/events' },
      { label: 'Rainbow Club', href: '/rainbow-club' },
      { label: 'Merchandise', href: '/merchandise' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'The Team', href: '/team' },
      { label: 'Career', href: '/career' },
      { label: 'Investors', href: '/investors' },
      { label: 'Franchise', href: '/franchise' },
      { label: 'Contact', href: '/contact' },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.brandStage}>
        <div className={styles.brandLockup}>
          <Link href="/" className={styles.brandLogo} aria-label="51 Rainbow home">
            <Image
              src="/home/nav-foot/h-orange.webp"
              alt="51 Rainbow Ice Cream"
              width={579}
              height={105}
              sizes="(max-width: 1088px) 90vw, 1200px"
              className={styles.brandLogoImage}
            />
          </Link>
        </div>

        {footerPeople.map((person) => (
          <Image
            key={person.src}
            src={person.src}
            alt=""
            aria-hidden="true"
            width={person.width}
            height={person.height}
            sizes="(max-width: 640px) 16vw, 10vw"
            className={`${styles.person} ${person.className}`}
          />
        ))}
      </div>

      <nav className={styles.footerNav} aria-label="Footer navigation">
        <div className={styles.columns}>
          {footerColumns.map((col) => (
            <div key={col.heading} className={styles.column}>
              <h3 className={styles.columnHeading}>{col.heading}</h3>
              <ul className={styles.linkList}>
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={styles.footerLink}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className={styles.column}>
            <h3 className={styles.columnHeading}>Say hello</h3>
            <ul className={styles.linkList}>
              <li>
                <a
                  href="https://www.instagram.com/51rainbowicecream"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerLink}
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@51rainbowicecream.com"
                  className={`${styles.footerLink} ${styles.emailLink}`}
                >
                  info@51rainbowicecream.com
                </a>
              </li>
              <li>
                <a href="tel:+919624800051" className={styles.footerLink}>
                  +91 96248 00051
                </a>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <div className={styles.legalBar}>
        <div className={styles.legalLinks}>
          <Link href="/privacy-policy" className={styles.legalLink}>
            Privacy Policy
          </Link>
          <Link href="/terms-and-conditions" className={styles.legalLink}>
            Terms and Conditions
          </Link>
        </div>
        <p className={styles.credit}>
          Developed by{' '}
          <a
            href="https://the3rdlayers.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className={styles.purple}>Brew</span>{' '}
            <span className={styles.orange}>My</span>{' '}
            <span className={styles.purple}>Socials</span>{' '}
            X{' '}
            <span className={styles.purple}>THE</span>{' '}
            <span className={styles.orange}>THREE</span>{' '}
            <span className={styles.purple}>LAYERS</span>
          </a>
        </p>
      </div>
    </footer>
  );
}
