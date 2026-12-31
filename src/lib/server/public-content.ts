import "server-only";
import type { BlogPost } from "@/app/content/blog-data";
import { CATEGORIES, type ProductCategory } from "@/data/categories";
import type { GalleryImage } from "@/data/gallery";
import { PRODUCTS, type Product } from "@/data/products";
import { slugify, type CollectionId, type Entry } from "@/lib/content/collections";
import { SEED_ENTRIES } from "@/lib/content/seed";
import { listPublished } from "./store";

async function load(collection: CollectionId): Promise<Entry[]> {
  try {
    return await listPublished(collection);
  } catch (error) {
    console.error(`Content database unavailable, showing built-in ${collection}`, error);
    return SEED_ENTRIES[collection];
  }
}

const text = (entry: Entry, name: string): string => {
  const value = entry.data[name];
  return typeof value === "string" ? value : "";
};

/** Names of the visible blog categories, in the order set in the dashboard. */
export async function getBlogCategories(): Promise<string[]> {
  return (await load("blog-categories")).map((entry) => text(entry, "name"));
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  const [posts, categories] = await Promise.all([load("blogs"), load("blog-categories")]);
  const names = new Map(categories.map((entry) => [text(entry, "slug"), text(entry, "name")]));
  return posts.flatMap((entry) => {
    const category = names.get(slugify(text(entry, "category")));
    if (!category) return []; // Its category is hidden.
    const coverImage = text(entry, "image") || undefined;
    return {
      slug: text(entry, "slug"),
      title: text(entry, "title"),
      category,
      excerpt: text(entry, "excerpt"),
      coverImage,
      thumbnail: text(entry, "thumbnail") || coverImage,
      cropPhotos: text(entry, "thumbnailFit") !== "whole",
      pdf: text(entry, "pdf") || undefined,
      content: Array.isArray(entry.data.content) ? entry.data.content : [],
    };
  });
}

export async function getBlogPost(slug: string): Promise<BlogPost | undefined> {
  return (await getBlogPosts()).find((post) => post.slug === slug);
}

/** Visible product categories, in menu order. */
export async function getCategories(): Promise<ProductCategory[]> {
  return (await load("product-categories")).map((entry) => {
    const slug = text(entry, "slug");
    // Colours are named after the category that first used them.
    const palette = CATEGORIES.find((c) => c.slug === text(entry, "colour")) ?? CATEGORIES[0];
    const image = text(entry, "image");
    return {
      id: slug,
      name: text(entry, "name"),
      subtitle: text(entry, "description"),
      slug,
      folder: slug,
      tagline: text(entry, "tagline"),
      composition: image,
      compositionFallback: image,
      bannerImage: image,
      colour: palette.slug,
      theme: palette.theme,
      productCount: 0,
    };
  });
}

// Product cards use a softer palette than their category page.
const themeByCategory = new Map(PRODUCTS.map((p) => [p.categorySlug, p.theme]));

export async function getProducts(): Promise<Product[]> {
  const [entries, categories] = await Promise.all([load("products"), getCategories()]);
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
  return entries.flatMap((entry) => {
    const category = categoryBySlug.get(text(entry, "category"));
    if (!category) return [];
    const name = text(entry, "name");
    return {
      id: entry.id,
      name,
      slug: slugify(name),
      categorySlug: category.slug,
      categoryName: category.name,
      image: text(entry, "image"),
      theme: themeByCategory.get(category.colour ?? category.slug) ?? category.theme,
      status: "verified" as const,
    };
  });
}

export async function getGalleryImages(): Promise<GalleryImage[]> {
  return (await load("gallery")).map((entry) => ({
    id: entry.id,
    image: text(entry, "image"),
    alt: text(entry, "alt"),
    size: text(entry, "size") as GalleryImage["size"],
    row: text(entry, "row") as GalleryImage["row"],
  }));
}

export interface ListingCard {
  id: string;
  title: string;
  tag: string;
  description: string;
  details: string[];
  image: string;
  linkUrl: string;
  linkLabel: string;
}

const card = (entry: Entry, tag: string, details: string[]): ListingCard => ({
  id: entry.id,
  title: text(entry, "title"),
  tag,
  description: text(entry, "description"),
  details: details.filter(Boolean),
  image: text(entry, "image"),
  linkUrl: text(entry, "linkUrl"),
  linkLabel: text(entry, "linkLabel") || "Find out more",
});

export async function getClubItems(): Promise<ListingCard[]> {
  return (await load("club")).map((entry) => card(entry, text(entry, "tag"), []));
}

export interface EventListing extends ListingCard {
  date: string;
  time: string;
  location: string;
  buttonLabel: string;
}

export const indiaToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

const eventDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" });

/** Upcoming events soonest first, past events most recent first. "Today" is India time. */
export async function getEvents(): Promise<{ upcoming: EventListing[]; past: EventListing[] }> {
  const entries = [...(await load("events"))].sort((a, b) =>
    text(a, "date").localeCompare(text(b, "date"))
  );
  const today = indiaToday();
  const toEvent = (entry: Entry): EventListing => ({
    ...card(entry, eventDate.format(new Date(`${text(entry, "date")}T00:00:00Z`)), [
      text(entry, "time"),
      text(entry, "location"),
    ]),
    date: text(entry, "date"),
    time: text(entry, "time"),
    location: text(entry, "location"),
    buttonLabel: text(entry, "linkLabel"),
  });
  return {
    upcoming: entries.filter((e) => text(e, "date") >= today).map(toEvent),
    past: entries.filter((e) => text(e, "date") < today).reverse().map(toEvent),
  };
}
