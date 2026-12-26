import Link from 'next/link';
import styles from './FranchiseCtaSection.module.css';

export default function FranchiseCtaSection() {
  return (
    <section
      className={styles.section}
      aria-labelledby="franchise-cta-title"
    >
      <div className={styles.arch}>
        <h2 id="franchise-cta-title" className={styles.title}>
          <span className={styles.titleBlack}>Let&apos;s Make Life a</span>{' '}
          <span className={styles.titleOrange}>Little Sweeter!</span>
        </h2>
        <p className={styles.description}>
          Got a sweet tooth for success? Open a 51 Rainbow in your city and
          serve up smiles, one scoop at a time.
        </p>
        <Link href="/franchise" className={styles.button}>
          Open a 51 Rainbow
        </Link>
      </div>
    </section>
  );
}
