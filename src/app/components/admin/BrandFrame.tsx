import type { ReactNode } from "react";
import Image from "next/image";
import styles from "./Admin.module.css";

const CUPS = ["falooda", "scoop", "thickshakes"];

/** The page around the login form and full-page messages. */
export default function BrandFrame({ children }: { children: ReactNode }) {
  return (
    <div className={styles.frame}>
      <div className={styles.frameBrand}>
        <Image
          src="/home/nav-foot/v-cream.webp"
          alt="51 Rainbow, since 1980"
          width={283}
          height={234}
          priority
          unoptimized
          className={styles.frameLogo}
        />
        <div className={styles.frameCups} aria-hidden="true">
          {CUPS.map((cup) => (
            <Image
              key={cup}
              src={`/images/products-hero-wheel/${cup}.webp`}
              alt=""
              width={590}
              height={900}
              sizes="260px"
              priority
            />
          ))}
        </div>
      </div>
      <div className={styles.frameMain}>{children}</div>
    </div>
  );
}
