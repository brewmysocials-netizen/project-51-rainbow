import Link from 'next/link';
import styles from './FooterInfo.module.css';

const LINK_ROWS = [
  [
    ['Home', '/'],
    ['Legacy', '/legacy'],
    ['Product', '/product'],
    ['Franchise', '/franchise'],
    ['Store Locator', '/storelocator'],
    ['Gallery', '/gallery'],
    ['Contact', '/contact'],
  ],
  [
    ['Investors', '/investors'],
    ['Career', '/career'],
    ['Merchandise', '/merchandise'],
    ['Checkout', '/merchandise/checkout'],
    ['Rainbow Club', '/rainbow-club'],
    ['Events', '/events'],
    ['Blogs', '/blogs'],
    ['The Team', '/team'],
  ],
];

/** Everything in the footer below the big logo: page links, contact pills, legal links and credit */
export default function FooterInfo() {
  return (
    <div className={styles.info}>
      <nav className={styles.links} aria-label="Footer navigation">
        {LINK_ROWS.map((row) => (
          <div key={row[0][0]} className={styles.row}>
            {row.map(([label, href]) => (
              <Link key={href} href={href} className={styles.link}>{label}</Link>
            ))}
          </div>
        ))}
      </nav>

      <div className={styles.contact} role="group" aria-label="Social media and direct contact">
        <a className={styles.pill} href="https://www.instagram.com/51rainbowicecreamsindia/" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <path d="M17 7h.01" />
          </svg>
          Instagram
        </a>
        <a className={styles.pill} href="mailto:info@51rainbowicecream.com">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3.5 7 8.5 6 8.5-6" />
          </svg>
          info@51rainbowicecream.com
        </a>
        <a className={styles.pill} href="tel:+919624800051">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6.5 3h2.8l1.7 4.5-2.2 1.6a12 12 0 0 0 6.1 6.1l1.6-2.2 4.5 1.7v2.8a2.5 2.5 0 0 1-2.7 2.5A16.5 16.5 0 0 1 4 5.7 2.5 2.5 0 0 1 6.5 3Z" />
          </svg>
          +91 96248 00051
        </a>
      </div>

      <div className={styles.legal}>
        <div className={styles.policies}>
          <Link href="/terms-and-conditions">Terms and Conditions</Link>
          <Link href="/privacy-policy">Privacy Policy</Link>
        </div>
        <p className={styles.credit}>
          Designed and Developed by{' '}
          <a href="https://brewmysocial.the3rdlayers.com/" target="_blank" rel="noopener noreferrer">
            <span className={styles.purple}>Brew</span> <span className={styles.orange}>My</span> <span className={styles.purple}>Socials</span> X{' '}
            <span className={styles.purple}>THE</span> <span className={styles.orange}>THREE</span> <span className={styles.purple}>LAYERS</span>
          </a>
        </p>
      </div>
    </div>
  );
}
