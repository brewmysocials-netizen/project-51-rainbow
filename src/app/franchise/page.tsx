import FranchiseSpot from "@/app/components/franchise/FranchiseSpot";
import styles from './page.module.css';

export default function Page() {
  return (
    <main className={styles.page} data-page-root>
      <FranchiseSpot />
    </main>
  );
}
