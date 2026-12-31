
import Image from "@/app/components/common/SiteImage";
import type { GalleryImage } from "@/data/gallery";
import styles from "./GalleryImageGridSection.module.css";

const ROWS = ["1", "2", "3"] as const;
// The marquee needs enough images to fill a wide screen before it loops.
const MIN_IMAGES_PER_ROW = 4;

function fillRow(images: GalleryImage[]): GalleryImage[] {
  if (images.length === 0) return images;
  const copies = Math.ceil(MIN_IMAGES_PER_ROW / images.length);
  return Array.from({ length: copies }, () => images).flat();
}

export default function GalleryImageGridSection({
  images,
}: {
  images: GalleryImage[];
}) {
  const galleryRows = ROWS.map((row) =>
    fillRow(images.filter((image) => image.row === row))
  ).filter((row) => row.length > 0);

  return (
    <section
      id="gallery-images"
      className={styles.section}
      aria-labelledby="gallery-grid-title"
    >
      <div className={styles.heading}>
        <p className={styles.eyebrow}>A taste of the fun</p>

        <h1 id="gallery-grid-title" className={styles.title}>
          Moments in every shade
        </h1>

        <p className={styles.description}>
          From first scoops to favorite flavors, here&apos;s a little look at
          life with Rainbow.
        </p>
      </div>

      <div className={styles.gallery}>
        {galleryRows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className={`${styles.row} ${
              rowIndex % 2 === 0
                ? styles.leftToRight
                : styles.rightToLeft
            }`}
          >
            <div className={styles.track}>
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className={styles.group}
                  aria-hidden={copy === 1}
                >
                  {row.map((image, imageIndex) => (
                    <figure
                      key={`${copy}-${image.image}-${imageIndex}`}
                      className={`${styles.card} ${
                        styles[image.size]
                      }`}
                    >
                      <Image
                        src={image.image}
                        alt={copy === 0 ? image.alt : ""}
                        fill
                        sizes="(max-width: 700px) 75vw, 35vw"
                        className={styles.image}
                      />
                    </figure>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
