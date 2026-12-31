import type { Metadata } from "next";
import { EventsPage } from "@/app/components";
import EventShops, { type ShopEvent } from "@/app/components/events/EventShops";
import { getEvents, indiaToday, type EventListing } from "@/lib/server/public-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events | 51 RAINBOW",
  description:
    "See what 51 Rainbow is planning next, or get in touch with our team to ask about an event.",
};

const opt = (value: string) => value.trim() || undefined;

const toShop = (event: EventListing): ShopEvent => ({
  id: event.id,
  title: event.title,
  date: event.date,
  time: opt(event.time),
  location: opt(event.location),
  description: opt(event.description),
  image: opt(event.image),
  buttonLink: opt(event.linkUrl),
  buttonText: opt(event.buttonLabel),
});

export default async function Page() {
  const { upcoming, past } = await getEvents();
  if (upcoming.length + past.length === 0) return <EventsPage />;
  return (
    <EventShops
      upcoming={upcoming.map(toShop)}
      past={past.map(toShop)}
      today={indiaToday()}
    />
  );
}
