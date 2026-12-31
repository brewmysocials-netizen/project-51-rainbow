import type { Metadata } from "next";
import { EventsPage } from "@/app/components";
import ListingPage from "@/app/components/content/ListingPage";
import { getEvents } from "@/lib/server/public-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events | 51 RAINBOW",
  description:
    "See what 51 Rainbow is planning next, or get in touch with our team to ask about an event.",
};

export default async function Page() {
  const { upcoming, past } = await getEvents();
  if (upcoming.length + past.length === 0) return <EventsPage />;
  return (
    <ListingPage
      eyebrow="Save the date"
      title="Events"
      description="Come and share a scoop with us."
      sections={[
        {
          heading: "Upcoming events",
          items: upcoming,
          empty: "No upcoming events right now. Check back soon.",
        },
        { heading: "Past events", items: past },
      ]}
    />
  );
}
