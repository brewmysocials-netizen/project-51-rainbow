import type { Metadata } from "next";
import LegacyMapJourney from "@/app/components/legacy/map/LegacyMapJourney";

/** Second option for the legacy page: the scroll-driven map journey. Kept out of search results. */
export const metadata: Metadata = {
  title: "Our Legacy | 51 RAINBOW — Heritage from 1980 to 2026",
  description:
    "Travel with the 51 Rainbow Ice Cream cart from our humble Baraf Gola beginnings in 1980 to 90+ franchises in 2026.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Our Legacy | 51 RAINBOW — Heritage from 1980 to 2026",
    description:
      "Travel with the 51 Rainbow Ice Cream cart from our humble Baraf Gola beginnings in 1980 to 90+ franchises in 2026.",
    images: ["/assets/legacy/legacy-baraf-gola.webp"],
  },
};

export default function LegacyMapPage() {
  return (
    <main>
      <LegacyMapJourney />
    </main>
  );
}
