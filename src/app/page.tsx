import HeroSection from '@/app/components/home/HeroSection';
import StorySection from '@/app/components/home/StorySection';
import BentoGridSection from '@/app/components/home/BentoGridSection';
import SuratMapSection from '@/app/components/home/SuratMapSection';
import ReviewSection from '@/app/components/home/ReviewSection';
import FranchiseCtaSection from '@/app/components/home/FranchiseCtaSection';
import styles from './page.module.css';

export default function Page() {
  return (
    <div className={styles.page}>
      <main>
        <HeroSection />
        <StorySection />
        <BentoGridSection />
        <ReviewSection />
        <FranchiseCtaSection />
        <SuratMapSection />
      </main>
    </div>
  );
}
