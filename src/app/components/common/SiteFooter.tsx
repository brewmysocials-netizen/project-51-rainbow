import Image from "next/image";
import Link from "next/link";
import FooterInfo from "./FooterInfo";
import styles from "./SiteFooter.module.css";

const footerPeople = [
  {
    src: "/home/footer-4.webp",
    className: styles.personLeft,
    width: 768,
    height: 1376,
  },
  {
    src: "/home/footer-3.webp",
    className: styles.personMiddle,
    width: 768,
    height: 1376,
  },
  {
    src: "/home/footer-1.webp",
    className: styles.personCouple,
    width: 928,
    height: 1152,
  },
  {
    src: "/home/footer-2.webp",
    className: styles.personRight,
    width: 768,
    height: 1376,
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
              sizes="(max-width: 1088px) 90vw, 980px"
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

      <FooterInfo />
    </footer>
  );
}
