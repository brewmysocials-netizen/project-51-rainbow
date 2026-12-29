import type { ReactNode } from "react";
import BrandFrame from "./BrandFrame";
import styles from "./Admin.module.css";

/** Full-page message in the login page's style. */
export default function AdminMessage({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <main data-admin>
      <BrandFrame>
        <div className={styles.frameForm}>
          <h1>{title}</h1>
          <p>{text}</p>
          {children}
        </div>
      </BrandFrame>
    </main>
  );
}
