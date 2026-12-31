import type { Metadata } from "next";
import { BlogsPage } from "@/app/components";
import { getBlogCategories, getBlogPosts } from "@/lib/server/public-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blogs | 51 Rainbow",
  description: "Stories, flavours, memories and little moments that make life sweeter.",
};

export default async function Page() {
  const [posts, categories] = await Promise.all([getBlogPosts(), getBlogCategories()]);
  return <BlogsPage posts={posts} categories={categories} />;
}
