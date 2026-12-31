import Image from "next/image";
import Link from "next/link";
import FooterInfo from "./FooterInfo";
import styles from "./SiteFooter.module.css";

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <Link href="/" className={styles.brand} aria-label="51 Rainbow home">
        {/* Logo and people are one image, built by scripts/build-footer-logo.mjs. */}
        <Image
          src="/home/footer-logo-people.webp"
          alt="51 Rainbow Ice Cream"
          width={2400}
          height={544}
          sizes="(max-width: 1224px) 98vw, 1200px"
          className={styles.brandImage}
        />
      </Link>

      <FooterInfo />
    </footer>
  );
}
