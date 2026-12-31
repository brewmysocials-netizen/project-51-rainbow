import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./MessagePage.module.css";

interface MessagePageProps {
  title: string;
  text: string;
  links: { href: string; label: string }[];
  /** Shows the big 4-scoop-4. Leave it out for other problems. */
  is404?: boolean;
  /** Shown first, for example a "Try again" button. */
  action?: ReactNode;
}

const Scoop = () => (
  <Image
    className={styles.scoop}
    src="/images/products-hero-wheel/scoop.webp"
    alt=""
    width={480}
    height={480}
    priority
  />
);

export default function MessagePage({ title, text, links, is404, action }: MessagePageProps) {
  return (
    <main className={styles.page}>
      <div className={styles.number} aria-hidden="true">
        {is404 ? <b>4</b> : null}
        <Scoop />
        {is404 ? <b>4</b> : null}
      </div>
      <h1>{title}</h1>
      <p>{text}</p>
      <div className={styles.links}>
        {action}
        {links.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </div>
    </main>
  );
}
