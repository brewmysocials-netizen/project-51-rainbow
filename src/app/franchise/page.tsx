import type { Metadata } from "next";
import { FranchisePage } from "@/app/components";
import styles from './page.module.css';

export const metadata: Metadata = {
  title: "Franchise | 51 Rainbow Ice Cream",
  description:
    "Open a 51 Rainbow parlour in your city. Learn about the franchise and talk to our team on WhatsApp.",
};

export default function Page() {
  return (
    <div className={styles.page} data-page-root>
      <FranchisePage />
    </div>
  );
}
