import type { Metadata } from "next";
import {
  GalleryCtaSection,
  GalleryImageGridSection,
} from "../components/gallery";
import { getGalleryImages } from "@/lib/server/public-content";
import styles from './page.module.css';

export const metadata: Metadata = {
  title: "Gallery | 51 Rainbow Ice Cream",
  description:
    "Scoops, faloodas, shakes and happy moments from 51 Rainbow Ice Cream parlours.",
};

export const dynamic = "force-dynamic";

export default async function Page() {
  return (
    <main className={styles.page} aria-label="Gallery">
      <GalleryImageGridSection images={await getGalleryImages()} />
      <GalleryCtaSection />
    </main>
  );
}
