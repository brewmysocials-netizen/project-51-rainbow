import type { Metadata } from "next";
import { RainbowClubPage } from "@/app/components";
import ListingPage from "@/app/components/content/ListingPage";
import { getClubItems } from "@/lib/server/public-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rainbow Club | 51 RAINBOW",
  description:
    "Rainbow Club: something for the people who love 51 Rainbow. Reach out with any questions.",
};

export default async function Page() {
  const items = await getClubItems();
  if (items.length === 0) return <RainbowClubPage />;
  return (
    <ListingPage
      eyebrow="For our regulars"
      title="Rainbow Club"
      description="Something for the people who love 51 Rainbow."
      sections={[{ items }]}
    />
  );
}
