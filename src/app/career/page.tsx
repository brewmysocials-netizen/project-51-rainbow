import type { Metadata } from "next";
import { CareerPage } from "@/app/components";

export const metadata: Metadata = {
  title: "Careers | 51 Rainbow Ice Cream",
  description:
    "Join the 51 Rainbow team. See what it is like to work with us and how to apply.",
};

export default function Page() {
  return <CareerPage />;
}
