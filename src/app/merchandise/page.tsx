import type { Metadata } from "next";
import { MerchandisePage } from "@/app/components";

export const metadata: Metadata = {
  title: "Merchandise | 51 Rainbow Ice Cream",
  description:
    "51 Rainbow merchandise and gift cards. Choose what you like and order on WhatsApp.",
};

export default function Page() {
  return <MerchandisePage />;
}
