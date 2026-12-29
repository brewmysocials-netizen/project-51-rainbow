import type { MetadataRoute } from "next";
import { getBlogPosts, getCategories } from "@/lib/server/public-content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const PAGES = [
  "",
  "/products",
  "/storelocator",
  "/legacy",
  "/blogs",
  "/gallery",
  "/events",
  "/rainbow-club",
  "/merchandise",
  "/franchise",
  "/investors",
  "/career",
  "/team",
  "/contact",
  "/privacy-policy",
  "/terms-and-conditions",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([getBlogPosts(), getCategories()]);
  return [
    ...PAGES,
    ...categories.map((category) => `/products/${category.slug}`),
    ...posts.map((post) => `/blogs/${post.slug}`),
  ].map((path) => ({ url: `${SITE_URL}${path}` }));
}
