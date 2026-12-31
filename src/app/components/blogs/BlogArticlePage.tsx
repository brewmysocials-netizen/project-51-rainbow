import Link from "next/link";
import FramedImage from "@/app/components/common/FramedImage";
import type { BlogPost } from "@/app/content/blog-data";
import styles from "./BlogArticlePage.module.css";

interface BlogArticlePageProps {
  post: BlogPost;
}

export default function BlogArticlePage({ post }: BlogArticlePageProps) {
  return (
    <main className={styles.articlePage}>
      <article className={styles.article}>
        <Link className={styles.backLink} href="/blogs">
          <span aria-hidden="true">←</span> All stories
        </Link>

        <header className={styles.articleHeader}>
          <span className={styles.category}>{post.category}</span>
          <h1>{post.title}</h1>
          <p className={styles.excerpt}>{post.excerpt}</p>
        </header>

        {post.coverImage && (
          <div className={styles.coverImage}>
            <FramedImage
              crop={post.cropPhotos}
              src={post.coverImage}
              alt={post.title}
              sizes="(max-width: 600px) 90vw, 820px"
              priority
            />
          </div>
        )}

        <div className={styles.articleBody}>
          {post.content.map((paragraph, index) => (
            <p key={`${post.slug}-paragraph-${index}`}>{paragraph}</p>
          ))}
        </div>

        {post.pdf && (
          <a
            className={styles.pdfLink}
            href={post.pdf}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open the PDF
          </a>
        )}

        <footer className={styles.articleFooter}>
          <Link className={styles.backLink} href="/blogs">
            <span aria-hidden="true">←</span> Explore more stories
          </Link>
        </footer>
      </article>
    </main>
  );
}
