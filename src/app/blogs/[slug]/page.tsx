import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogArticlePage from "@/app/components/blogs/BlogArticlePage";
import { getBlogPost } from "@/lib/server/public-content";

export const dynamic = "force-dynamic";

interface BlogArticleRouteProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BlogArticleRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return { title: "Story Not Found | 51 Rainbow" };
  return {
    title: `${post.title} | 51 Rainbow`,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      ...(post.coverImage && { images: [post.coverImage] }),
    },
  };
}

export default async function BlogArticleRoute({ params }: BlogArticleRouteProps) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) notFound();
  return <BlogArticlePage post={post} />;
}
