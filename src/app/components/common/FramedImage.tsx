import Image from "./SiteImage";
import styles from "./FramedImage.module.css";

interface Props {
  src: string;
  alt: string;
  sizes: string;
  /** Fill the frame and cut the edges off, instead of showing the whole photo. */
  crop?: boolean;
  className?: string;
  priority?: boolean;
}

/**
 * Fits a photo of any shape into its parent, which sets the size and is positioned.
 * Space left around the photo is filled with a blurred copy of it.
 */
export default function FramedImage({ src, alt, sizes, crop, className, priority }: Props) {
  if (crop) {
    return (
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`${styles.crop} ${className ?? ""}`} />
    );
  }
  return (
    <>
      <Image src={src} alt="" aria-hidden="true" fill sizes="64px" className={styles.backdrop} />
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`${styles.whole} ${className ?? ""}`} />
    </>
  );
}
