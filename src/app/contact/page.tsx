import type { Metadata } from "next";
import { ContactPage } from '@/app/components';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: "Contact Us | 51 Rainbow Ice Cream",
  description:
    "Call, message or write to 51 Rainbow Ice Cream about orders, feedback or anything else.",
};

export default function Page() {
  return (
    <div className={styles.page}>
      <ContactPage />
    </div>
  );
}
