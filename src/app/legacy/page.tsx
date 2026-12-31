import type { Metadata } from "next";
import LegacyNotebook from "@/app/components/legacy/notebook/LegacyNotebook";

export const metadata: Metadata = {
  title: "Our Legacy | 51 RAINBOW — Heritage from 1980 to 2026",
  description:
    "Explore the 51 Rainbow Ice Cream vertical heritage timeline from our humble Baraf Gola cart in 1980 to 90+ franchises in 2026. Handcrafted recipes, natural ingredients, pure happiness.",
  openGraph: {
    title: "Our Legacy | 51 RAINBOW — Heritage from 1980 to 2026",
    description:
      "Explore the 51 Rainbow Ice Cream vertical heritage timeline from our humble Baraf Gola cart in 1980 to 90+ franchises in 2026. Handcrafted recipes, natural ingredients, pure happiness.",
    images: ["/assets/legacy/legacy-baraf-gola.webp"],
  },
};

export default function LegacyPage() {
  return (
    <main>
      <LegacyNotebook />
    </main>
  );
}
