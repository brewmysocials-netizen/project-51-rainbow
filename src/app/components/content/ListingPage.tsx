import SiteImage from "@/app/components/common/SiteImage";
import type { ListingCard } from "@/lib/server/public-content";
import base from "./ContentListingPage.module.css";
import styles from "./ListingPage.module.css";

interface ListingPageProps {
  eyebrow: string;
  title: string;
  description: string;
  sections: { heading?: string; items: ListingCard[]; empty?: string }[];
}

export default function ListingPage({ eyebrow, title, description, sections }: ListingPageProps) {
  return (
    <main className={base.page}>
      <header className={base.intro}>
        <p className={base.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        <p className={base.description}>{description}</p>
      </header>

      {sections.map(({ heading, items, empty }) =>
        items.length === 0 && !empty ? null : (
          <section className={styles.section} key={heading ?? title} aria-label={heading ?? title}>
            {heading ? <h2 className={styles.heading}>{heading}</h2> : null}
            {items.length === 0 ? <p className={base.emptyState}>{empty}</p> : null}
            <div className={styles.grid}>
              {items.map((item) => (
                <article className={styles.card} key={item.id}>
                  {item.image ? (
                    <div className={styles.imageFrame}>
                      <SiteImage
                        src={item.image}
                        alt=""
                        fill
                        sizes="(max-width: 700px) 92vw, (max-width: 1000px) 45vw, 380px"
                        className={styles.image}
                      />
                    </div>
                  ) : null}
                  <div className={styles.body}>
                    {item.tag ? <p className={styles.tag}>{item.tag}</p> : null}
                    <h3>{item.title}</h3>
                    {item.details.map((detail) => (
                      <p className={styles.detail} key={detail}>
                        {detail}
                      </p>
                    ))}
                    <p className={styles.description}>{item.description}</p>
                    {item.linkUrl ? (
                      <a className={styles.link} href={item.linkUrl}>
                        {item.linkLabel}
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )
      )}
    </main>
  );
}
