import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  CategoryHero,
  CategoryQuickNav,
  CategoryProductGrid,
  getCategoryThemeStyles,
  isScoopCategory,
} from '@/app/components/products';
import { getCategories, getProducts } from '@/lib/server/public-content';
import '@/styles/products.css';

export const dynamic = 'force-dynamic';

interface CategoryPageProps {
  params: Promise<{
    category: string;
  }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category: slug } = await params;
  const category = (await getCategories()).find((c) => c.slug === slug.toLowerCase());

  if (!category) {
    return {
      title: 'Category Not Found | 51 Rainbow Ice Cream',
    };
  }

  return {
    title: `${category.name} | 51 Rainbow Ice Cream`,
    description: category.subtitle || `${category.name} from 51 Rainbow Ice Cream, Surat.`,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category: slug } = await params;
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === slug.toLowerCase());

  if (!category) {
    notFound();
  }

  const products = (await getProducts()).filter((p) => p.categorySlug === category.slug);
  const isScoop = isScoopCategory(category.slug);

  return (
    <main
      className="products-wrapper"
      style={getCategoryThemeStyles(category.theme)}
    >
      {/* Category Hero: Centered composition with title directly beneath */}
      <CategoryHero category={category} />

      {/* Clean Category Navigation Pills Bar */}
      <CategoryQuickNav categories={categories} currentSlug={category.slug} />

      {/* Product Cards Grid with Clean White Surfaces & Signature Melting Edges */}
      <CategoryProductGrid
        products={products}
        isScoopCategory={isScoop}
        categoryName={category.name}
      />
    </main>
  );
}
