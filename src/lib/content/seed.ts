import { blogPosts } from "@/app/content/blog-data";
import { GALLERY_IMAGES } from "@/data/gallery";
import { CATEGORIES } from "@/data/categories";
import { PRODUCTS } from "@/data/products";
import { slugify, type CollectionId, type Entry, type EntryData } from "./collections";

const entry = (id: string, index: number, data: EntryData): Entry => ({
  id,
  position: index + 1,
  published: true,
  data,
});

/**
 * The content the site launched with. It filled the database once (migrations 0002 and 0003)
 * and is shown if the database cannot be reached. Editing it does not change the live site.
 */
export const SEED_ENTRIES: Record<CollectionId, Entry[]> = {
  blogs: blogPosts.map((post, i) =>
    entry(`blog-${post.slug}`, i, {
      title: post.title,
      slug: post.slug,
      category: post.category,
      excerpt: post.excerpt,
      image: post.coverImage ?? "",
      content: post.content,
    })
  ),
  "blog-categories": [...new Set(blogPosts.map((post) => post.category))].map((name, i) =>
    entry(`blog-category-${slugify(name)}`, i, { name, slug: slugify(name) })
  ),
  "product-categories": CATEGORIES.map((category, i) =>
    entry(`product-category-${category.slug}`, i, {
      name: category.name,
      slug: category.slug,
      description: category.subtitle,
      tagline: category.tagline,
      image: `/images/products-hero-wheel/${category.slug}.webp`,
      colour: category.slug,
    })
  ),
  events: [],
  products: PRODUCTS.map((product, i) =>
    entry(product.id, i, {
      name: product.name,
      category: product.categorySlug,
      image: product.image,
    })
  ),
  club: [],
  gallery: GALLERY_IMAGES.map(({ id, image, alt, size, row }, i) =>
    entry(id, i, { image, alt, size, row })
  ),
};
