import React from 'react';
import { Metadata } from 'next';
import { getCategories, getProducts } from '@/lib/server/public-content';
import { STORES } from '@/data/stores';
import FaqSection, { FaqItem } from '@/app/components/common/FaqSection';
import ProductsV2Client, {
  CategoryGroup,
} from '@/app/components/products/v2/ProductsV2Client';
import ClosingBanner from '@/app/components/products/v2/ClosingBanner';
import styles from '@/app/components/products/v2/ProductsV2.module.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Explore The Products | 51 Rainbow Ice Cream',
  description:
    'Explore 51 Rainbow’s complete universe of handcrafted artisan scoops, royal faloodas, thickshakes, sundaes, waffles, ice cream cakes, and cold coco.',
};

const CATEGORY_SOFT_TINTS: Record<string, { sectionBg: string; archFill: string }> = {
  scoop: { sectionBg: '#FFF4E8', archFill: '#FFE2C7' },
  falooda: { sectionBg: '#FDF0F4', archFill: '#FAD7E3' },
  thickshakes: { sectionBg: '#FEF8E4', archFill: '#FCECB8' },
  sundaes: { sectionBg: '#F5EFFC', archFill: '#E6D6F9' },
  cakes: { sectionBg: '#FEF0F3', archFill: '#FAD7DF' },
  waffles: { sectionBg: '#EEF8FD', archFill: '#D4ECFA' },
  'brownie-desserts': { sectionBg: '#F2F8EE', archFill: '#DCEDD2' },
  coco: { sectionBg: '#FBF1F3', archFill: '#F2D8DD' },
  smoothies: { sectionBg: '#FFF6E3', archFill: '#FDE7BC' },
  'fresh-cream': { sectionBg: '#F5EFFC', archFill: '#E6D6F9' },
  milkshakes: { sectionBg: '#EDF7FC', archFill: '#D2ECFA' },
  'live-ice-cream': { sectionBg: '#F1F9F0', archFill: '#D6EED3' },
  'party-tubs': { sectionBg: '#FFF5E6', archFill: '#FCE2BF' },
};

const faqs = (categoryNames: string[]): FaqItem[] => [
  {
    question: 'What categories of desserts does 51 Rainbow offer?',
    answer:
      `51 Rainbow offers ${categoryNames.length} collections handcrafted with 100% pure dairy milk, fresh fruits, and zero artificial vegetable fats: ${new Intl.ListFormat('en').format(categoryNames)}.`,
  },
  {
    question: 'Can I buy 51 Rainbow ice cream packs for parties or home gatherings?',
    answer:
      'Yes. Our Family Party Tubs collection features super-saver 750ml takeaway tubs made with 100% pure dairy milk across classic scoops, dry fruit, fusion, and seasonal flavours.',
  },
  {
    question: 'Where can I find a 51 Rainbow outlet near me?',
    answer:
      'You can browse all 56 listed 51 Rainbow parlours across India and Texas (USA) on our Store Locator page (/storelocator), filter by Country, State, or City/Town, view outlet phone links, and open Google Maps directions.',
  },
  {
    question: 'How do I enquire about opening a 51 Rainbow franchise?',
    answer:
      'Visit our Franchise page (/franchise) to reach out via WhatsApp, or submit an investment and franchise expansion enquiry through the Investors (/investors) or Contact (/contact) pages.',
  },
];

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  const groups: CategoryGroup[] = categories.map((category) => {
    const palette = CATEGORY_SOFT_TINTS[category.colour ?? category.slug] ?? {
      sectionBg: '#FFF8EE',
      archFill: '#F6E9D5',
    };
    return {
      category,
      products: products.filter((p) => p.categorySlug === category.slug),
      tintBg: palette.sectionBg,
      archFillColor: palette.archFill,
    };
  }).filter((group) => group.products.length > 0);

  return (
    <main className={styles.page}>
      {groups.length > 0 && (
        <ProductsV2Client groups={groups} allProducts={products} />
      )}

      <FaqSection
        items={faqs(groups.map((group) => group.category.name))}
        heading="Questions, Scooped"
        headingId="products-v2-faq-title"
        showContactCta={true}
      />

      <ClosingBanner totalStores={STORES.length} />
    </main>
  );
}
